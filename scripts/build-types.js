/**
 * Writes TypeScript declarations for every component into `types/`, so a
 * TypeScript host gets autocompletion and checks for props, events, slots and
 * exported methods. It reads the components with Svelte's own parser (already a
 * dev dependency), so the kit needs no extra tooling.
 *
 * A prop's type comes from its default value: a string default types a string,
 * an array an array, an arrow function a function, `null`/`undefined` stays
 * open. A doc comment on the line before `export let` becomes its JSDoc.
 *
 *   node scripts/build-types.js          write types/
 *   renderTypes()                        the same text, for the drift test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'svelte/compiler';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const componentsDir = path.join(root, 'src', 'components');

// Types written by hand in types/helpers.d.ts that a component prop may name.
const HELPER_TYPES = [
  'Palette',
  'ThemeName',
  'Mode',
  'ThemePalettes',
  'ThemeCheck',
  'ThemeReport',
  'Toast',
  'Shortcut',
  'ShortcutRegistry',
  'Rule',
  'FormApi',
];

// The text inside `@type { ... }`, braces counted, so object types survive.
function statedType(doc) {
  const at = doc ? doc.indexOf('@type') : -1;
  if (at < 0) return null;
  const open = doc.indexOf('{', at);
  if (open < 0) return null;
  let depth = 0;
  for (let index = open; index < doc.length; index += 1) {
    if (doc[index] === '{') depth += 1;
    else if (doc[index] === '}') {
      depth -= 1;
      if (depth === 0) return { type: doc.slice(open + 1, index).trim(), start: at, end: index + 1 };
    }
  }
  return null;
}

function typeOfInit(node) {
  if (!node) return 'any';
  switch (node.type) {
    case 'Literal':
      if (node.value === null) return 'any';
      if (typeof node.value === 'string') return 'string';
      if (typeof node.value === 'number') return 'number';
      if (typeof node.value === 'boolean') return 'boolean';
      return 'any';
    case 'TemplateLiteral':
      return 'string';
    case 'UnaryExpression':
      return node.operator === '-' || node.operator === '+' ? 'number' : node.operator === '!' ? 'boolean' : 'any';
    case 'ArrayExpression': {
      const kinds = new Set(node.elements.map((element) => typeOfInit(element)));
      return kinds.size === 1 && !kinds.has('any') ? `${[...kinds][0]}[]` : 'any[]';
    }
    case 'ObjectExpression':
      return 'Record<string, any>';
    case 'ArrowFunctionExpression':
    case 'FunctionExpression':
      return `(${node.params.map((_, index) => `arg${index}: any`).join(', ')}) => any`;
    case 'NewExpression':
      return node.callee?.name === 'Date' ? 'Date | string | number' : 'any';
    case 'Identifier':
      if (node.name === 'undefined') return 'any';
      if (node.name === 'Infinity') return 'number';
      return 'any';
    case 'MemberExpression':
      return 'any';
    default:
      return 'any';
  }
}

function docBefore(source, start) {
  const before = source.slice(0, start).trimEnd();
  if (before.endsWith('*/')) {
    const open = before.lastIndexOf('/**');
    if (open >= 0) return before.slice(open);
  }
  const lines = before.split('\n');
  const comments = [];
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].trim();
    if (!line.startsWith('//')) break;
    comments.unshift(line.replace(/^\/\/\s?/, ''));
  }
  return comments.length ? `/** ${comments.join(' ')} */` : '';
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach((child) => walk(child, visit));
    else if (value && typeof value === 'object' && typeof value.type === 'string') walk(value, visit);
  }
}

export function describeComponent(file) {
  const source = fs.readFileSync(file, 'utf-8');
  const ast = parse(source);
  const props = [];
  const methods = [];
  const body = ast.instance?.content?.body || [];
  const scriptOffset = ast.instance?.content?.start ?? 0;
  for (const statement of body) {
    if (statement.type !== 'ExportNamedDeclaration') continue;
    const declaration = statement.declaration;
    if (declaration?.type === 'VariableDeclaration') {
      for (const item of declaration.declarations) {
        const kind = declaration.kind;
        const name = item.id.name;
        if (kind === 'const') {
          methods.push({ name, type: typeOfInit(item.init), doc: docBefore(source, statement.start) });
        } else {
          props.push({ name, type: typeOfInit(item.init), optional: true, doc: docBefore(source, statement.start) });
        }
      }
    } else if (declaration?.type === 'FunctionDeclaration') {
      const params = declaration.params.map((param, index) => `${param.name || `arg${index}`}?: any`).join(', ');
      methods.push({ name: declaration.id.name, type: `(${params}) => any`, doc: docBefore(source, statement.start) });
    } else if (!declaration && statement.specifiers) {
      for (const specifier of statement.specifiers) {
        if (specifier.exported.name === 'class') props.push({ name: 'class', type: 'string', optional: true, doc: '' });
      }
    }
  }
  void scriptOffset;

  const events = new Set();
  const forwarded = new Set();
  // Events come from `dispatch` calls anywhere, the markup included
  // (`on:click={() => dispatch('remove')}`). A name may be a ternary of two
  // strings, or a parameter of a helper such as `forward(name, event)`: then
  // the strings passed to that helper, and its default, are the names.
  const tree = { type: 'Root', instance: ast.instance?.content, html: ast.html };
  const helpers = new Map();
  const namesOf = (node) => {
    if (node?.type === 'Literal' && typeof node.value === 'string') return [node.value];
    if (node?.type === 'ConditionalExpression') return [...namesOf(node.consequent), ...namesOf(node.alternate)];
    return [];
  };
  walk(tree, (node) => {
    if (node.type !== 'FunctionDeclaration' || !node.id) return;
    walk(node.body, (inner) => {
      const argument = inner.type === 'CallExpression' && inner.callee?.name === 'dispatch' ? inner.arguments[0] : null;
      if (argument?.type !== 'Identifier') return;
      const index = node.params.findIndex(
        (param) => param.name === argument.name || param.left?.name === argument.name,
      );
      if (index < 0) return;
      helpers.set(node.id.name, index);
      namesOf(node.params[index].right).forEach((name) => events.add(name));
    });
  });
  walk(tree, (node) => {
    if (node.type !== 'CallExpression') return;
    if (node.callee?.name === 'dispatch') namesOf(node.arguments[0]).forEach((name) => events.add(name));
    else if (helpers.has(node.callee?.name)) {
      namesOf(node.arguments[helpers.get(node.callee.name)]).forEach((name) => events.add(name));
    }
  });
  const slots = new Map();
  walk(ast.html, (node) => {
    if (node.type === 'EventHandler' && !node.expression) {
      events.add(node.name);
      forwarded.add(node.name);
    }
    if (node.type === 'Slot') {
      const nameAttr = node.attributes.find((attribute) => attribute.name === 'name');
      const slotName = nameAttr ? nameAttr.value[0]?.data : 'default';
      const lets = node.attributes.filter((attribute) => attribute.type === 'Attribute' && attribute.name !== 'name');
      const fields = slots.get(slotName) || new Set();
      lets.forEach((attribute) => fields.add(attribute.name));
      slots.set(slotName, fields);
    }
  });
  // A prop whose default says too little (an empty list, a null) can state its
  // type in a JSDoc `@type {…}` above it. The kit's helper types named there
  // point at the hand-written declarations.
  const header = source.match(/\/\*\*[\s\S]*?\*\//)?.[0] || '';
  for (const prop of props) {
    // The component's own header comment can sit right above its first prop; it
    // never states that prop's type.
    if (!prop.doc || prop.doc === header) continue;
    const stated = statedType(prop.doc);
    if (!stated) continue;
    prop.type = stated.type.replace(new RegExp(`\\b(${HELPER_TYPES.join('|')})\\b`, 'g'), "import('../helpers').$1");
    // Only the tag goes; any words beside it, on the same line or not, stay.
    const rest = (prop.doc.slice(0, stated.start) + prop.doc.slice(stated.end))
      .replace(/^\/\*\*|\*\/$/g, '')
      .split('\n')
      .map((line) => line.replace(/^\s*\*\s?/, '').trim())
      .filter(Boolean)
      .join(' ')
      .trim();
    prop.doc = rest ? `/** ${rest} */` : '';
  }
  for (const match of header.matchAll(/^\s*\*\s+([A-Za-z]+):\s+([\w-]+(?:\s*\|\s*[\w-]+)+)\s*(?:\(|$)/gm)) {
    const prop = props.find((item) => item.name === match[1]);
    if (prop && prop.type === 'string') {
      prop.type = match[2]
        .split('|')
        .map((choice) => `'${choice.trim()}'`)
        .join(' | ');
    }
  }
  return { props, methods, events: [...events].sort(), forwarded, slots };
}

const DOM_EVENTS = {
  click: 'MouseEvent',
  dblclick: 'MouseEvent',
  contextmenu: 'MouseEvent',
  mouseenter: 'MouseEvent',
  mouseleave: 'MouseEvent',
  keydown: 'KeyboardEvent',
  keyup: 'KeyboardEvent',
  focus: 'FocusEvent',
  blur: 'FocusEvent',
  focusin: 'FocusEvent',
  focusout: 'FocusEvent',
  pointerdown: 'PointerEvent',
  pointerup: 'PointerEvent',
  pointermove: 'PointerEvent',
  input: 'Event',
  change: 'Event',
  submit: 'SubmitEvent',
  scroll: 'Event',
};

const indent = (text, spaces) =>
  text
    .split('\n')
    .map((line) => (line ? ' '.repeat(spaces) + line : line))
    .join('\n');

function renderComponent(name, info) {
  const props = info.props
    .map(
      (prop) =>
        `${prop.doc ? `${indent(prop.doc, 4)}\n` : ''}    ${prop.name === 'class' ? "'class'" : prop.name}?: ${prop.type};`,
    )
    .join('\n');
  const events = info.events
    .map(
      (event) =>
        `    ${JSON.stringify(event)}: ${info.forwarded.has(event) && DOM_EVENTS[event] ? DOM_EVENTS[event] : 'CustomEvent<any>'};`,
    )
    .join('\n');
  const slots = [...info.slots.entries()]
    .map(
      ([slot, fields]) => `    ${JSON.stringify(slot)}: { ${[...fields].map((field) => `${field}: any;`).join(' ')} };`,
    )
    .join('\n');
  const methods = info.methods
    .map((method) => `${method.doc ? `${indent(method.doc, 2)}\n` : ''}  ${method.name}: ${method.type};`)
    .join('\n');
  return `// Generated by scripts/build-types.js from src/components/${name}.svelte. Do not edit by hand.
import { SvelteComponent } from 'svelte';

export interface ${name}Props {
${props}
  [attribute: \`aria-\${string}\` | \`data-\${string}\`]: any;
}

export interface ${name}Events {
${events}
  [event: string]: CustomEvent<any> | Event;
}

export interface ${name}Slots {
${slots}
}

export default class ${name} extends SvelteComponent<${name}Props, ${name}Events, ${name}Slots> {
${methods}
}
`;
}

/** Every generated file, as `{ relative path: text }`. */
export function renderTypes() {
  const files = {};
  const names = fs
    .readdirSync(componentsDir)
    .filter((file) => file.endsWith('.svelte'))
    .map((file) => file.replace(/\.svelte$/, ''))
    .sort();
  for (const name of names) {
    files[`components/${name}.svelte.d.ts`] = renderComponent(
      name,
      describeComponent(path.join(componentsDir, name + '.svelte')),
    );
  }
  files['index.d.ts'] = renderIndex();
  Object.assign(files, renderSubpaths());
  return files;
}

// The public surface, read from src/index.js: components point at their
// generated declarations, everything else at the hand-written helpers.
function renderIndex() {
  const source = fs.readFileSync(path.join(root, 'src', 'index.js'), 'utf-8');
  const lines = ['// Generated by scripts/build-types.js from src/index.js. Do not edit by hand.'];
  const helpers = [];
  for (const match of source.matchAll(/export \{([^}]*)\} from '([^']+)';/g)) {
    const names = match[1]
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
    const from = match[2];
    const component = names.length === 1 && /^default as /.test(names[0]);
    if (component) lines.push(`export { ${names[0]} } from '${from.replace('./components/', './components/')}';`);
    else helpers.push(...names);
  }
  lines.push(`export { ${helpers.sort().join(', ')} } from './helpers';`);
  lines.push(`export type { ${HELPER_TYPES.join(', ')} } from './helpers';`);
  return `${lines.join('\n')}\n`;
}

// The subpath entries of package.json: `chat` points at its components, the
// plain modules at the same hand-written helpers as the root entry.
const SUBPATHS = ['chat', 'motion', 'themes', 'field', 'fonts', 'profiles'];
function renderSubpaths() {
  const files = {};
  for (const name of SUBPATHS) {
    const source = fs.readFileSync(path.join(root, 'src', `${name}.js`), 'utf-8');
    const lines = [`// Generated by scripts/build-types.js from src/${name}.js. Do not edit by hand.`];
    for (const match of source.matchAll(/export \{ default as (\w+) \} from '\.\/components\/(\w+)\.svelte';/g)) {
      lines.push(`export { default as ${match[1]} } from './components/${match[2]}.svelte';`);
    }
    const names = [...source.matchAll(/^export (?:async )?(?:const|function|let) (\w+)/gm)].map((match) => match[1]);
    if (names.length) lines.push(`export { ${names.sort().join(', ')} } from './helpers';`);
    files[`${name}.d.ts`] = `${lines.join('\n')}\n`;
  }
  files['tailwind-preset.d.ts'] =
    "// Generated by scripts/build-types.js. Do not edit by hand.\nimport { tailwindPreset } from './helpers';\nexport default tailwindPreset;\n";
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const out = path.join(root, 'types');
  fs.rmSync(path.join(out, 'components'), { recursive: true, force: true });
  for (const file of fs.readdirSync(out)) if (file !== 'helpers.d.ts') fs.rmSync(path.join(out, file), { force: true });
  fs.mkdirSync(path.join(out, 'components'), { recursive: true });
  const files = renderTypes();
  for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(out, file), text);
  console.log(
    `types: ${Object.keys(files).filter((file) => file.startsWith('components/')).length} component declarations, ${Object.keys(files).length} files`,
  );
}

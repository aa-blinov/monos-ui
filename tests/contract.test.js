import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const componentsDir = path.join(root, 'src', 'components');
const components = fs.readdirSync(componentsDir).filter((name) => name.endsWith('.svelte'));
// Internal parts ship with src and are held to the same colour rules, though they are not exported.
const internals = fs
  .readdirSync(path.join(componentsDir, 'internal'))
  .filter((name) => name.endsWith('.svelte'))
  .map((name) => path.join('internal', name));
const allComponents = [...components, ...internals];

test('no component reaches into an application', () => {
  const forbidden = /from\s+['"](?:\.\.\/)+(?:stores|strings|lib\/api|lib\/app-shell)/;
  const offenders = allComponents.filter((name) =>
    forbidden.test(fs.readFileSync(path.join(componentsDir, name), 'utf-8')),
  );
  expect(offenders).toEqual([]);
});

test('no component carries a literal colour', () => {
  const offenders = [];
  for (const name of allComponents) {
    const source = fs.readFileSync(path.join(componentsDir, name), 'utf-8');
    if (/#[0-9a-f]{3,8}\b/i.test(source)) offenders.push(`${name}: hex`);
    if (/\brgba?\(/i.test(source)) offenders.push(`${name}: rgb`);
  }
  expect(offenders).toEqual([]);
});

test('every component is exported from the package', () => {
  const index = fs.readFileSync(path.join(root, 'src', 'index.js'), 'utf-8');
  for (const name of components) {
    expect(index, `${name} is missing from src/index.js`).toContain(
      `components/${name.replace(/\.svelte$/, '')}.svelte`,
    );
  }
});

test('the styles entry brings tokens, themes and base together', () => {
  const index = fs.readFileSync(path.join(root, 'src', 'styles', 'index.css'), 'utf-8');
  expect(index).toContain('./tokens.css');
  expect(index).toContain('./themes.css');
  expect(index).toContain('./base.css');
  expect(index).toContain('./profiles.css');
});

test('the package exposes source, styles and the Tailwind preset', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
  expect(pkg.name).toBe('@monos/ui');
  expect(pkg.svelte).toBe('./src/index.js');
  expect(pkg.exports['./styles.css']).toBe('./src/styles/index.css');
  expect(pkg.exports['./tailwind-preset'].default).toBe('./src/tailwind-preset.js');
  expect(pkg.exports['./chat'].svelte).toBe('./src/chat.js');
  expect(pkg.types).toBe('./types/index.d.ts');
  expect(pkg.files).toContain('types');
  // TypeScript takes the first condition that matches, so \`types\` leads, and
  // every declaration an entry names has to exist.
  for (const [entry, target] of Object.entries(pkg.exports)) {
    if (typeof target === 'string') continue;
    expect(Object.keys(target)[0], entry).toBe('types');
    expect(fs.existsSync(path.join(root, target.types)), target.types).toBe(true);
  }
});

// Soft and faint ink fall under AA on the pressed surface in several themes, so
// any class list that paints surface-2 has to write its text in full ink.
test('text on the pressed surface is full ink', () => {
  const offenders = [];
  for (const name of allComponents) {
    const source = fs.readFileSync(path.join(componentsDir, name), 'utf-8');
    for (const [chunk] of source.matchAll(/["'`][^"'`]*["'`]/g)) {
      const classes = chunk.split(/\s+/);
      const paints = classes.some((token) => /^(?:[a-z-]+:)*bg-surface-2$/.test(token) && !token.startsWith('hover:'));
      const soft = classes.some((token) => /^text-ink-(?:soft|faint|muted)$/.test(token));
      if (paints && soft) offenders.push(`${name}: ${chunk.slice(0, 80)}`);
    }
  }
  expect(offenders).toEqual([]);
});

// jsdom never runs Tailwind, so the preset is compiled here for real: an object
// in `screens` once switched off every `max-*` variant without a test noticing.
test('the preset keeps max-* variants and adds touch:', async () => {
  const { default: postcss } = await import('postcss');
  const { default: tailwind } = await import('tailwindcss');
  const { default: preset } = await import('../src/tailwind-preset.js');
  const html = '<div class="max-sm:h-11 max-[380px]:h-9 touch:h-11 ease-ui-out border-line-control"></div>';
  const result = await postcss([
    tailwind({ presets: [preset], content: [{ raw: html, extension: 'html' }], corePlugins: { preflight: false } }),
  ]).process('@tailwind utilities;', { from: undefined });
  expect(result.css).toContain('.max-sm\\:h-11');
  expect(result.css).toContain('.max-\\[380px\\]\\:h-9');
  expect(result.css).toMatch(/@media \(pointer: coarse\)[\s\S]*\.touch\\:h-11/);
  expect(result.css).toContain('.ease-ui-out');
  expect(result.css).toContain('.border-line-control');
});

test('the preset leaves the host app its own easing', async () => {
  const { default: preset } = await import('../src/tailwind-preset.js');
  const curves = preset.theme.extend.transitionTimingFunction;
  for (const name of ['DEFAULT', 'in', 'out', 'in-out']) expect(curves).not.toHaveProperty(name);
});

// hsl() and Tailwind's own black and white are colours too. The colour panel is
// the one exemption: its gradients are the colour model, the thing being picked.
test('no component reaches for hsl() or the default palette', () => {
  const exempt = new Set([path.join('internal', 'ColorPanel.svelte')]);
  const offenders = [];
  for (const name of allComponents) {
    if (exempt.has(name)) continue;
    const source = fs.readFileSync(path.join(componentsDir, name), 'utf-8');
    if (/\bhsla?\(/i.test(source)) offenders.push(`${name}: hsl`);
    if (/\b(?:bg|text|border|from|to|via|ring|fill|stroke)-(?:black|white)\b/.test(source))
      offenders.push(`${name}: black/white`);
  }
  expect(offenders).toEqual([]);
});

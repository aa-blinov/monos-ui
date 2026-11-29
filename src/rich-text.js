/**
 * The HTML RichTextEditor accepts, and the cleaner that keeps it to that. It
 * runs on every paste and on every value the editor reports, so what leaves
 * the editor holds only these tags and a checked link address. Internal.
 *
 * It needs a DOM (a browser or jsdom) and parses into an inert <template>, so
 * nothing in the input runs or loads while it is read. It is a guard for the
 * editor, not a server-side sanitizer: a host that stores the HTML cleans it
 * again where it is stored.
 */

/** Tags kept as they are. */
const KEEP = new Set(['p', 'br', 'strong', 'em', 'code', 'a', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote']);

/** Tags renamed to their kept equivalent. */
const RENAME = {
  b: 'strong',
  i: 'em',
  h1: 'h2',
  h4: 'h3',
  h5: 'h3',
  h6: 'h3',
  div: 'p',
  tt: 'code',
  kbd: 'code',
  samp: 'code',
};

/** Tags dropped with everything inside them: code, styles, embedded documents and form controls. */
const DROP = new Set([
  'script',
  'style',
  'template',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'noscript',
  'noembed',
  'title',
  'head',
  'meta',
  'link',
  'base',
  'textarea',
  'select',
  'option',
  'button',
  'input',
  'form',
  'img',
  'video',
  'audio',
  'picture',
  'source',
  'canvas',
]);

const BLOCK = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote']);
const INLINE_EMPTY_DROPS = new Set(['strong', 'em', 'code', 'a']);

/**
 * A link address the editor keeps: absolute http, https or mailto. Anything
 * else, `javascript:` and `data:` above all, is refused. A bare domain gets
 * https in front, the way a person types it.
 */
export function safeHref(value) {
  // Control characters and spaces inside a scheme are how `java\tscript:` slips past a naive check.
  const raw = String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .trim();
  if (!raw) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(raw);
  if (scheme) {
    const name = scheme[1].toLowerCase();
    if (name !== 'http' && name !== 'https' && name !== 'mailto') return null;
    if (name !== 'mailto' && !/^https?:\/\/[^\s/]/i.test(raw)) return null;
    return raw.replace(/\s/g, '%20');
  }
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(raw) && !raw.startsWith('.')) return `https://${raw}`;
  return null;
}

function hasBlockChild(node) {
  for (const child of node.childNodes) {
    if (child.nodeType !== 1) continue;
    const tag = child.tagName.toLowerCase();
    const mapped = RENAME[tag] || tag;
    if (BLOCK.has(mapped) || hasBlockChild(child)) return true;
  }
  return false;
}

function cleanChildren(source, target, doc) {
  for (const child of [...source.childNodes]) cleanNode(child, target, doc);
}

function cleanNode(node, target, doc) {
  if (node.nodeType === 3) {
    target.appendChild(doc.createTextNode(node.nodeValue));
    return;
  }
  if (node.nodeType !== 1) return;
  const tag = node.tagName.toLowerCase();
  if (DROP.has(tag)) return;
  let name = RENAME[tag] || tag;
  // A paragraph cannot hold blocks; a div full of paragraphs just lets them through.
  if (name === 'p' && hasBlockChild(node)) name = null;
  if (!name || !KEEP.has(name)) {
    cleanChildren(node, target, doc);
    return;
  }
  // Nothing block-level goes inside a paragraph or a heading: the parser would split it anyway.
  if (BLOCK.has(name) && name !== 'li' && target.nodeType === 1 && /^(P|H2|H3)$/.test(target.tagName)) {
    cleanChildren(node, target, doc);
    return;
  }
  const element = doc.createElement(name);
  if (name === 'a') {
    const href = safeHref(node.getAttribute('href'));
    if (!href) {
      cleanChildren(node, target, doc);
      return;
    }
    element.setAttribute('href', href);
    element.setAttribute('rel', 'noopener noreferrer nofollow');
  }
  if (name === 'li' && !(target.nodeType === 1 && /^(UL|OL)$/.test(target.tagName))) {
    // A stray list item becomes a paragraph rather than an invalid li.
    const paragraph = doc.createElement('p');
    cleanChildren(node, paragraph, doc);
    target.appendChild(paragraph);
    return;
  }
  cleanChildren(node, element, doc);
  if (INLINE_EMPTY_DROPS.has(name) && !element.textContent) return;
  // The parser leaves an empty paragraph behind a block it closed early; a blank line keeps its <br>.
  if (BLOCK.has(name) && name !== 'li' && !element.childNodes.length) return;
  target.appendChild(element);
}

function escapeText(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * The input with only the editor's tags left. Attributes go, except a checked
 * `href` on a link; comments go; text stays as text. An editor holding only an
 * empty paragraph reports an empty string.
 */
export function sanitizeHtml(html, doc = typeof document === 'undefined' ? null : document) {
  if (!html) return '';
  if (!doc) return escapeText(String(html).replace(/<[^>]*>/g, ''));
  const template = doc.createElement('template');
  template.innerHTML = String(html);
  const out = doc.createElement('div');
  cleanChildren(template.content, out, doc);
  return out.textContent.trim() ? out.innerHTML : '';
}

/**
 * Plain text as editor HTML: blank lines split paragraphs and single line
 * breaks become <br>. Used for a paste that carries no HTML.
 */
export function textToHtml(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .filter((block) => block.length)
    .map((block) => `<p>${escapeText(block).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

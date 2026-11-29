/**
 * Helpers shared by the overlays that leave their parent: the context menu, the
 * hover card and the command palette. They are kept out of `src/index.js` on
 * purpose; a host reaches for `Portal` or `Popover`, not for these.
 */

/** Moves a node to the body so an `overflow: hidden` or a transformed ancestor cannot clip it. */
// Where each moved panel was written, so a layer opened from inside a popover
// still counts as inside it after the move to the body.
const origins = new WeakMap();

/**
 * Whether `target` sits in `container`, following moved panels back to the
 * place they were written. A menu opened inside a popover is moved to the
 * body; a click on it is still a click inside the popover.
 */
export function containsThroughPortals(container, target) {
  let node = target;
  while (node) {
    if (container.contains(node)) return true;
    const layer = node.closest?.('[data-ui-portal]');
    node = layer ? origins.get(layer) : null;
  }
  return false;
}

export function portal(node) {
  if (typeof document === 'undefined') return {};
  if (node.parentElement) origins.set(node, node.parentElement);
  node.setAttribute('data-ui-portal', '');
  // A panel moved to the body keeps the reading direction of where it was written.
  const direction = node.parentElement ? window.getComputedStyle(node.parentElement).direction : '';
  if (direction && !node.hasAttribute('dir') && direction !== window.getComputedStyle(document.body).direction) {
    node.setAttribute('dir', direction);
  }
  document.body.appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}

/**
 * Places a box of `width` x `height` at a point and keeps it on screen. When the
 * box does not fit below or to the right it opens the other way, which is what
 * a desktop context menu does at the edge of a window.
 */
// The width a panel may use: the window less a classic scrollbar, which
// window.innerWidth counts and a panel must not slide under.
export function viewportWidth() {
  return document.documentElement?.clientWidth || window.innerWidth;
}

export function placeAtPoint(x, y, width, height, margin = 8) {
  const vw = viewportWidth();
  const vh = window.innerHeight;
  let left = x;
  let top = y;
  if (left + width + margin > vw) left = Math.max(margin, x - width);
  if (top + height + margin > vh) top = Math.max(margin, y - height);
  return {
    left: Math.min(left, Math.max(margin, vw - width - margin)),
    top: Math.min(top, Math.max(margin, vh - height - margin)),
  };
}

/** True when the node sits in right-to-left text, from `dir` on it or any ancestor. */
export function isRtl(node) {
  if (typeof window === 'undefined') return false;
  // A listener on the window or the document reads the page's direction.
  const element = node instanceof Element ? node : document.documentElement;
  const direction = window.getComputedStyle(element).direction;
  if (direction) return direction === 'rtl';
  // Without computed styles (a test DOM), the nearest `dir` attribute decides.
  return element.closest('[dir]')?.getAttribute('dir') === 'rtl';
}

/**
 * The arrow key as the reading direction means it: in right-to-left text the
 * left arrow moves forward, as the WAI-ARIA patterns ask. Other keys pass
 * through unchanged.
 */
export function logicalKey(
  event,
  node = event?.currentTarget instanceof Element ? event.currentTarget : event?.target,
) {
  const key = event?.key;
  if ((key === 'ArrowLeft' || key === 'ArrowRight') && isRtl(node)) {
    return key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
  }
  return key;
}

/**
 * Places a floating box next to an anchor rectangle. `side` is the preferred
 * side; it flips when that side has no room, then the cross axis is clamped.
 */
export function placeNextTo(
  rect,
  width,
  height,
  { side = 'bottom', align = 'start', gap = 8, margin = 8, rtl = false } = {},
) {
  // In right-to-left text "after" is to the left and "start" is the right edge.
  if (rtl) {
    if (side === 'right' || side === 'left') side = side === 'right' ? 'left' : 'right';
    else if (align !== 'center') align = align === 'start' ? 'end' : 'start';
  }
  const vw = viewportWidth();
  const vh = window.innerHeight;
  let actual = side;
  if (side === 'bottom' && rect.bottom + gap + height + margin > vh && rect.top - gap - height > margin) actual = 'top';
  if (side === 'top' && rect.top - gap - height < margin && rect.bottom + gap + height + margin <= vh)
    actual = 'bottom';
  if (side === 'right' && rect.right + gap + width + margin > vw && rect.left - gap - width > margin) actual = 'left';
  if (side === 'left' && rect.left - gap - width < margin && rect.right + gap + width + margin <= vw) actual = 'right';

  let left;
  let top;
  if (actual === 'bottom' || actual === 'top') {
    top = actual === 'bottom' ? rect.bottom + gap : rect.top - gap - height;
    left =
      align === 'end' ? rect.right - width : align === 'center' ? rect.left + rect.width / 2 - width / 2 : rect.left;
  } else {
    left = actual === 'right' ? rect.right + gap : rect.left - gap - width;
    top =
      align === 'end' ? rect.bottom - height : align === 'center' ? rect.top + rect.height / 2 - height / 2 : rect.top;
  }
  left = Math.min(Math.max(margin, left), Math.max(margin, vw - width - margin));
  top = Math.min(Math.max(margin, top), Math.max(margin, vh - height - margin));
  return { left, top, side: actual };
}

const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/**
 * Turns `mod+k` or `shift+alt+p` into a matcher for a keydown event. `mod` is
 * Command on a Mac and Control elsewhere, the way every editor reads it.
 */
export function parseShortcut(shortcut) {
  if (!shortcut) return () => false;
  const parts = String(shortcut).toLowerCase().split('+');
  const key = parts.pop();
  const want = {
    meta: parts.includes('meta') || (parts.includes('mod') && isMac()),
    ctrl: parts.includes('ctrl') || (parts.includes('mod') && !isMac()),
    alt: parts.includes('alt'),
    shift: parts.includes('shift'),
  };
  // Option and Shift change `event.key` (Option+P is "π" on a Mac, Shift+1 is
  // "!"), so a letter or a digit also matches by its physical key.
  const code = /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : null;
  return (event) =>
    (event.key?.toLowerCase() === key || (code !== null && event.code === code)) &&
    event.metaKey === want.meta &&
    event.ctrlKey === want.ctrl &&
    event.altKey === want.alt &&
    event.shiftKey === want.shift;
}

/**
 * The key caps for a shortcut string, with the platform's own symbols. `labels`
 * renames any cap by its key name (`{ ctrl: 'Strg', escape: 'Échap' }`), so a
 * keyboard in another language shows its own words.
 */
export function shortcutKeys(shortcut, labels = {}) {
  if (!shortcut) return [];
  const mac = isMac();
  const names = {
    mod: mac ? '⌘' : 'Ctrl',
    meta: mac ? '⌘' : 'Win',
    ctrl: mac ? '⌃' : 'Ctrl',
    alt: mac ? '⌥' : 'Alt',
    shift: mac ? '⇧' : 'Shift',
    enter: '↵',
    backspace: '⌫',
    escape: 'Esc',
    arrowup: '↑',
    arrowdown: '↓',
    arrowleft: '←',
    arrowright: '→',
  };
  return String(shortcut)
    .split('+')
    .map(
      (part) => labels[part.toLowerCase()] || names[part.toLowerCase()] || part.charAt(0).toUpperCase() + part.slice(1),
    );
}

/**
 * Scores a query against a label. A substring wins over a scattered match, an
 * early match over a late one, a word start over the middle of a word. The
 * returned ranges are the characters to mark in the label.
 */
export function fuzzyMatch(query, text) {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  const t = String(text || '');
  const lower = t.toLowerCase();
  if (!q) return { score: 1, ranges: [] };
  const at = lower.indexOf(q);
  if (at >= 0) {
    const wordStart = at === 0 || /[\s\-_/.]/.test(lower[at - 1]);
    return { score: 100 - at + (wordStart ? 20 : 0), ranges: [[at, at + q.length]] };
  }
  const ranges = [];
  let from = 0;
  let gaps = 0;
  for (const char of q) {
    if (char === ' ') continue;
    const index = lower.indexOf(char, from);
    if (index < 0) return null;
    gaps += index - from;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === index) last[1] = index + 1;
    else ranges.push([index, index + 1]);
    from = index + 1;
  }
  return { score: Math.max(1, 50 - gaps - ranges.length * 2), ranges };
}

/** Splits a label into marked and plain parts for a set of ranges. */
export function markRanges(text, ranges) {
  const parts = [];
  let from = 0;
  for (const [start, end] of ranges || []) {
    if (start > from) parts.push({ text: text.slice(from, start), mark: false });
    parts.push({ text: text.slice(start, end), mark: true });
    from = end;
  }
  if (from < text.length) parts.push({ text: text.slice(from), mark: false });
  return parts;
}

// What Tab can reach. A roving widget (tabs, a calendar, a tree) keeps its
// other items at tabindex -1; a trap that counted them would take one as its
// last stop and let Tab walk out of the dialog.
export const TABBABLE =
  'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

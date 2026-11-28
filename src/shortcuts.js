/**
 * One list of keyboard shortcuts for a whole app. The host declares each
 * shortcut once; the same list runs the keys, draws the help dialog and keeps
 * two features from claiming one key without anybody noticing.
 *
 *   const registry = createShortcuts();
 *   registry.register({ id: 'new', keys: 'mod+n', label: 'New note', group: 'File', run: newNote });
 *   <div use:shortcuts={registry}>…</div>                       keys pressed inside the node
 *   <div use:shortcuts={{ registry, global: true }}>…</div>     keys pressed anywhere on the page
 *
 * `keys` is one shortcut or an array of alternatives, written as `parseShortcut`
 * reads them (`mod+shift+z`). `scope` separates shortcuts that are allowed to
 * share keys, because only one of them is ever listening.
 */
import { writable } from 'svelte/store';
import { parseShortcut } from './floating.js';

const MODIFIERS = ['mod', 'meta', 'ctrl', 'alt', 'shift'];

const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// A production build has nobody to read the warning; anything else is a developer.
const dev = () => import.meta.env?.PROD !== true;

/**
 * A matcher like `parseShortcut`, except that a punctuation key ignores Shift
 * unless it is written: `?` is Shift+/ on one layout and Shift+, on another, so
 * the character is the shortcut, not the key under it.
 */
export function shortcutMatcher(shortcut) {
  if (!shortcut) return () => false;
  const parts = String(shortcut).toLowerCase().split('+');
  const key = parts[parts.length - 1];
  const match = parseShortcut(shortcut);
  if (key.length !== 1 || /[a-z0-9]/.test(key) || parts.includes('shift')) return match;
  return (event) =>
    match({
      key: event.key,
      code: event.code,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      shiftKey: false,
    });
}

function keyList(keys) {
  return (Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(String);
}

// `mod+K` and `ctrl+k` are the same keys off a Mac; the conflict check compares what is pressed.
function normalize(shortcut) {
  const parts = shortcut.toLowerCase().split('+');
  const key = parts.pop();
  const mods = new Set(parts.map((part) => (part === 'mod' ? (isMac() ? 'meta' : 'ctrl') : part)));
  return [...MODIFIERS.filter((name) => mods.has(name)), key].join('+');
}

/** True for an element a person types into, where a bare letter belongs to the text. */
export function isTextField(target) {
  if (!target || typeof target.closest !== 'function') return false;
  if (target.closest('[contenteditable]:not([contenteditable="false"])')) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = (target.getAttribute('type') || 'text').toLowerCase();
  return !['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'].includes(type);
}

export function createShortcuts() {
  const entries = new Map();
  const store = writable([]);

  function publish() {
    store.set(
      [...entries.values()].map((entry) => {
        const { matchers: _matchers, normalized: _normalized, ...shortcut } = entry;
        return shortcut;
      }),
    );
  }

  function register({ id, keys, label = '', group = '', scope = 'global', when, run, allowInFields = false }) {
    if (!id) throw new Error('A shortcut needs an id');
    const list = keyList(keys);
    const normalized = list.map(normalize);
    if (dev()) {
      for (const other of entries.values()) {
        if (other.id === id || other.scope !== scope) continue;
        const shared = normalized.filter((key) => other.normalized.includes(key));
        if (shared.length) {
          console.warn(
            `[@monos/ui] Shortcuts "${other.id}" and "${id}" both use ${shared.join(', ')} in scope "${scope}"; the first one registered runs.`,
          );
        }
      }
    }
    entries.set(id, {
      id,
      keys: list.length === 1 ? list[0] : list,
      label,
      group,
      scope,
      when,
      run,
      allowInFields,
      matchers: list.map(shortcutMatcher),
      normalized,
    });
    publish();
    return () => unregister(id);
  }

  function unregister(id) {
    if (entries.delete(id)) publish();
  }

  /** Runs the first shortcut that matches and may run now; true when one ran. */
  function handle(event) {
    // A control that already answered the key (a menu's typeahead, a field's Escape) keeps it.
    if (!event || event.defaultPrevented || event.isComposing) return false;
    const inField = isTextField(event.target);
    for (const entry of entries.values()) {
      if (inField && !entry.allowInFields) continue;
      if (!entry.matchers.some((match) => match(event))) continue;
      if (entry.when && !entry.when(event)) continue;
      event.preventDefault();
      entry.run?.(event);
      return true;
    }
    return false;
  }

  return { register, unregister, list: { subscribe: store.subscribe }, handle };
}

/**
 * Listens for the registry's keys on the node, or on the window with
 * `{ registry, global: true }`. A node only hears keys while focus is inside
 * it, which keeps one panel's shortcuts from firing in another.
 */
export function shortcuts(node, options) {
  let registry = null;
  let target = null;

  const onKeydown = (event) => registry?.handle(event);

  function update(next) {
    const config = next && typeof next.handle === 'function' ? { registry: next } : next || {};
    const nextTarget = config.global && typeof window !== 'undefined' ? window : node;
    registry = config.registry || null;
    if (nextTarget === target) return;
    target?.removeEventListener('keydown', onKeydown);
    target = nextTarget;
    target.addEventListener('keydown', onKeydown);
  }

  update(options);
  return {
    update,
    destroy() {
      target?.removeEventListener('keydown', onKeydown);
    },
  };
}

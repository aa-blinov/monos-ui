/**
 * The registry Footnotes shares with every FootnoteRef inside it. A note is
 * numbered by its first reference, in the order references register, which is
 * the order they appear in markup rendered at once. Internal.
 */
import { writable } from 'svelte/store';

export const FOOTNOTES = Symbol('footnotes');

/**
 * `notes` maps a key to text for references that do not carry their own.
 * Returns the store of entries and the functions a reference uses.
 */
export function createFootnotes(uid) {
  // Insertion-ordered: the first reference to a key decides its number.
  const entries = new Map();
  const store = writable([]);
  let serial = 0;

  function publish() {
    store.set(
      [...entries.values()].map((entry, index) => ({
        key: entry.key,
        number: index + 1,
        note: entry.note,
        noteId: `ui-fn-${uid}-${entry.slug}`,
        refs: entry.refs.map((ref, at) => ({ id: ref.id, occurrence: at + 1 })),
      })),
    );
  }

  function register(key, note) {
    serial += 1;
    let entry = entries.get(key);
    if (!entry) {
      entry = { key, note: note ?? '', slug: entries.size + 1 + '-' + serial, refs: [] };
      entries.set(key, entry);
    } else if (note && !entry.note) {
      entry.note = note;
    }
    const ref = { id: `ui-fnref-${uid}-${serial}` };
    entry.refs.push(ref);
    publish();
    return {
      id: ref.id,
      // A reference whose text changes after it registered keeps the note current.
      setNote(next) {
        if (!next || entry.note === next) return;
        entry.note = next;
        publish();
      },
      unregister() {
        entry.refs = entry.refs.filter((item) => item !== ref);
        if (!entry.refs.length) entries.delete(key);
        publish();
      },
    };
  }

  return { entries: store, register };
}

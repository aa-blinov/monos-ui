/**
 * The registry Footnotes shares with every FootnoteRef inside it. A note is
 * numbered by the position of its first reference in the page. References
 * register as they are created, which on the server and on a first render is
 * already the order of the text; once each reference is in the document, the
 * notes are sorted by where their references sit, so a reference that appears
 * later (behind an {#if}) still takes the number its place in the text gives
 * it. Internal.
 */
import { writable } from 'svelte/store';

export const FOOTNOTES = Symbol('footnotes');

// Earlier in the document first. A reference not yet in the page keeps its place.
function byPosition(a, b) {
  if (!a?.node || !b?.node || a.node === b.node || typeof Node === 'undefined') return 0;
  return a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function createFootnotes(uid) {
  // Insertion-ordered; `reorder` rebuilds it in document order.
  const entries = new Map();
  const store = writable([]);
  let serial = 0;
  let pending = false;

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

  function reorder() {
    pending = false;
    const list = [...entries.values()];
    for (const entry of list) entry.refs.sort(byPosition);
    list.sort((a, b) => byPosition(a.refs[0], b.refs[0]));
    const changed = list.some((entry, index) => entry !== [...entries.values()][index]);
    if (changed) {
      entries.clear();
      for (const entry of list) entries.set(entry.key, entry);
    }
    publish();
  }

  // One sort after a batch of references mount or leave, not one per reference.
  function schedule() {
    if (pending) return;
    pending = true;
    Promise.resolve().then(reorder);
  }

  function register(key, note) {
    serial += 1;
    let entry = entries.get(key);
    if (!entry) {
      entry = { key, note: note ?? '', slug: `${entries.size + 1}-${serial}`, refs: [] };
      entries.set(key, entry);
    } else if (note && !entry.note) {
      entry.note = note;
    }
    const ref = { id: `ui-fnref-${uid}-${serial}`, node: null };
    entry.refs.push(ref);
    publish();
    return {
      id: ref.id,
      // The reference's link, once it is in the page, places its note.
      attach(node) {
        if (ref.node === node) return;
        ref.node = node;
        schedule();
      },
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
        // The reference that placed its note may be the one leaving, so the
        // note's place follows its next reference in the text.
        schedule();
      },
    };
  }

  return { entries: store, register };
}

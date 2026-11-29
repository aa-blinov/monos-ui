/**
 * The text edits behind MarkdownEditor's toolbar and keys, as pure functions:
 * each takes the text and the selection and returns the new text and the new
 * selection. Internal; MarkdownEditor is the public surface.
 *
 * `{ text, start, end }` in, `{ text, start, end }` out. A function that has
 * nothing to do returns null, so a key it does not own keeps its usual job.
 */

/** Where the lines touched by [start, end] begin and end. */
function lineSpan(text, start, end) {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  // A selection that ends right after a newline does not touch the next line.
  const stop = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const next = text.indexOf('\n', stop);
  return { from, to: next === -1 ? text.length : next };
}

/**
 * Wraps the selection in a marker (`**`, `_`, `` ` ``), or unwraps it when the
 * marker is already around it. An empty selection gets a pair with the caret
 * between.
 */
export function toggleWrap({ text, start, end }, marker) {
  const size = marker.length;
  const before = text.slice(start - size, start);
  const after = text.slice(end, end + size);
  if (before === marker && after === marker) {
    return {
      text: text.slice(0, start - size) + text.slice(start, end) + text.slice(end + size),
      start: start - size,
      end: end - size,
    };
  }
  const inner = text.slice(start, end);
  // A selected word that carries its own markers loses them.
  if (inner.length >= size * 2 && inner.startsWith(marker) && inner.endsWith(marker)) {
    const bare = inner.slice(size, inner.length - size);
    return { text: text.slice(0, start) + bare + text.slice(end), start, end: start + bare.length };
  }
  return {
    text: text.slice(0, start) + marker + inner + marker + text.slice(end),
    start: start + size,
    end: end + size,
  };
}

/**
 * A link around the selection. The address placeholder is selected so typing
 * replaces it; with nothing selected the caret goes between the brackets.
 */
export function insertLink({ text, start, end }, placeholder = 'https://') {
  const inner = text.slice(start, end);
  const link = `[${inner}](${placeholder})`;
  const next = text.slice(0, start) + link + text.slice(end);
  if (!inner) return { text: next, start: start + 1, end: start + 1 };
  const urlStart = start + inner.length + 3;
  return { text: next, start: urlStart, end: urlStart + placeholder.length };
}

const ORDERED = /^(\s*)(\d+)[.)]\s/;

/**
 * Puts a prefix (`## `, `> `, `- `, `1. `) on every line the selection
 * touches, or takes it off when every one already has it. A numbered list
 * counts up. A line that carries another block prefix trades it for this one.
 */
export function toggleLinePrefix({ text, start, end }, prefix) {
  const { from, to } = lineSpan(text, start, end);
  const lines = text.slice(from, to).split('\n');
  const ordered = prefix === '1. ';
  const has = (line) => (ordered ? ORDERED.test(line) : line.startsWith(prefix));
  const remove = lines.every((line) => !line.trim() || has(line)) && lines.some((line) => line.trim());
  const other = /^(#{1,6}\s|>\s|[-*+]\s|\d+[.)]\s)/;
  let count = 0;
  const changed = lines.map((line) => {
    if (remove) return ordered ? line.replace(ORDERED, '$1') : line.slice(prefix.length);
    if (!line.trim() && lines.length > 1) return line;
    count += 1;
    const bare = line.replace(other, '');
    return `${ordered ? `${count}. ` : prefix}${bare}`;
  });
  const block = changed.join('\n');
  const next = text.slice(0, from) + block + text.slice(to);
  if (start === end) {
    const shift = block.length - (to - from);
    // The caret keeps its place in the words, after the new prefix.
    const caret = Math.max(from, Math.min(from + block.length, start + (lines.length === 1 ? shift : 0)));
    return { text: next, start: caret, end: caret };
  }
  return { text: next, start: from, end: from + block.length };
}

/** A fenced code block around the selected lines, or an empty one with the caret inside. */
export function toggleCodeBlock({ text, start, end }) {
  const { from, to } = lineSpan(text, start, end);
  const block = text.slice(from, to);
  const fenced = /^```[^\n]*\n([\s\S]*)\n```$/.exec(block);
  if (fenced) {
    const inner = fenced[1];
    return { text: text.slice(0, from) + inner + text.slice(to), start: from, end: from + inner.length };
  }
  if (start === end && !block.trim()) {
    const fence = '```\n\n```';
    return { text: text.slice(0, from) + fence + text.slice(to), start: from + 4, end: from + 4 };
  }
  const wrapped = `\`\`\`\n${block}\n\`\`\``;
  return { text: text.slice(0, from) + wrapped + text.slice(to), start: from + 4, end: from + 4 + block.length };
}

const LIST = /^(\s*)([-*+]|\d+[.)]|>)(\s+)(\[[ xX]\]\s+)?/;

/**
 * Enter inside a list or a quote starts the next item with the same marker
 * (a number counts up, a task box comes back unticked). Enter on an empty item
 * ends the list instead.
 */
export function continueList({ text, start, end }) {
  if (start !== end) return null;
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const line = text.slice(from, start);
  const match = LIST.exec(line);
  if (!match) return null;
  const [whole, indent, marker, space, task] = match;
  const lineEnd = text.indexOf('\n', start);
  const rest = text.slice(start, lineEnd === -1 ? text.length : lineEnd);
  if (!line.slice(whole.length).trim() && !rest.trim()) {
    // An empty item: the marker goes and the list ends here.
    return { text: text.slice(0, from) + text.slice(start), start: from, end: from };
  }
  const number = /^\d+/.exec(marker);
  const nextMarker = number ? `${Number(number[0]) + 1}${marker.slice(number[0].length)}` : marker;
  const insert = `\n${indent}${nextMarker}${space}${task ? '[ ] ' : ''}`;
  return {
    text: text.slice(0, start) + insert + text.slice(end),
    start: start + insert.length,
    end: start + insert.length,
  };
}

/**
 * Tab and Shift+Tab move list items in and out by two spaces. Only list lines
 * take the key: elsewhere Tab still leaves the field, so the keyboard is never
 * caught in it.
 */
export function indentList({ text, start, end }, outdent = false) {
  const { from, to } = lineSpan(text, start, end);
  const lines = text.slice(from, to).split('\n');
  if (!lines.every((line) => !line.trim() || /^\s*([-*+]|\d+[.)])\s/.test(line))) return null;
  if (!lines.some((line) => line.trim())) return null;
  let firstShift = 0;
  let total = 0;
  const changed = lines.map((line, index) => {
    if (!line.trim()) return line;
    let next;
    if (outdent) {
      const cut = line.startsWith('  ') ? 2 : line.startsWith(' ') ? 1 : 0;
      next = line.slice(cut);
    } else next = `  ${line}`;
    const shift = next.length - line.length;
    if (index === 0) firstShift = shift;
    total += shift;
    return next;
  });
  if (!total) return outdent ? { text, start, end } : null;
  const block = changed.join('\n');
  return {
    text: text.slice(0, from) + block + text.slice(to),
    start: Math.max(from, start + firstShift),
    end: Math.max(from, end + total),
  };
}

/**
 * The smallest replacement that turns `before` into `after`: one range of the
 * old text and what goes there. Inserting only that keeps the browser's undo
 * history in step with what changed.
 */
export function replacement(before, after) {
  let head = 0;
  const limit = Math.min(before.length, after.length);
  while (head < limit && before[head] === after[head]) head += 1;
  let tail = 0;
  while (tail < limit - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) {
    tail += 1;
  }
  return { from: head, to: before.length - tail, insert: after.slice(head, after.length - tail) };
}

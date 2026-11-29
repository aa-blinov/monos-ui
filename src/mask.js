/**
 * Pattern masks for MaskedField. A mask is a string where `9` takes a digit,
 * `a` a letter and `*` a digit or a letter; every other character is a
 * literal the field writes itself. A backslash makes the next character a
 * literal, so `\9` is a nine. Internal; MaskedField is the public surface.
 *
 * The raw value is only what the person typed into the slots: `9161234567`
 * for `+7 (999) 999-99-99`. Every step is a pure function, so the caret maths
 * is tested without a browser.
 */

const SLOTS = {
  9: /\d/,
  a: /\p{L}/u,
  '*': /[\p{L}\d]/u,
};

const SLOT_CHAR = /[\p{L}\d]/gu;

/** The mask as a list of slots and literals. */
export function parseMask(mask) {
  const tokens = [];
  const text = String(mask ?? '');
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '\\' && i + 1 < text.length) {
      i += 1;
      tokens.push({ literal: text[i] });
    } else if (SLOTS[char]) tokens.push({ slot: SLOTS[char] });
    else tokens.push({ literal: char });
  }
  return tokens;
}

/** How many characters the mask takes. */
export function capacity(tokens) {
  return tokens.filter((token) => token.slot).length;
}

/**
 * The text the field shows for a raw value, and the raw characters it used. A
 * literal is written once a slot after it is filled, so the field never ends
 * on a dangling separator; a raw character that does not fit its slot is
 * dropped. Position k of the shown text is always token k of the mask.
 */
export function renderMasked(raw, tokens) {
  let shown = '';
  let used = '';
  let pending = '';
  let index = 0;
  const chars = Array.from(String(raw ?? ''));
  for (const token of tokens) {
    if (index >= chars.length) break;
    if (token.literal !== undefined) {
      pending += token.literal;
      continue;
    }
    while (index < chars.length && !token.slot.test(chars[index])) index += 1;
    if (index >= chars.length) break;
    shown += pending + chars[index];
    used += chars[index];
    pending = '';
    index += 1;
  }
  return { shown, raw: used };
}

/** The shown text alone. */
export function formatMasked(raw, tokens) {
  return renderMasked(raw, tokens).shown;
}

/**
 * Reads pasted or autofilled text back to raw characters. The walk follows the
 * mask: a character equal to the literal the mask expects is that literal, one
 * that fits the slot is raw, anything else is skipped, and a missing literal is
 * passed over. So `+7 916 123-45-67`, `79161234567` and `(916) 1234567` all
 * read as `9161234567` against `+7 (999) 999-99-99`.
 */
export function readMasked(text, tokens) {
  const chars = Array.from(String(text ?? ''));
  let raw = '';
  let t = 0;
  let i = 0;
  const limit = capacity(tokens);
  while (i < chars.length && raw.length < limit && t < tokens.length) {
    const char = chars[i];
    const token = tokens[t];
    if (token.literal !== undefined) {
      if (char === token.literal) i += 1;
      t += 1;
      continue;
    }
    if (token.slot.test(char)) {
      raw += char;
      t += 1;
    }
    i += 1;
  }
  return raw;
}

/** How many raw characters stand before position `index` of the shown text. */
export function rawBefore(index, tokens) {
  let count = 0;
  for (let k = 0; k < index && k < tokens.length; k += 1) if (tokens[k].slot) count += 1;
  return count;
}

/**
 * Applies one edit of the shown text to the raw value. The edit is found by
 * comparing the old and the new text: what was removed and what was put in its
 * place. A typed character is taken as it is, so a mask that starts with `+7`
 * still accepts a 7; a longer insertion (a paste, an autofill) is read against
 * the rest of the mask, which drops a repeated prefix. A Backspace or Delete
 * that only removed a literal removes the character next to it instead, so
 * the caret never sticks on a separator. Returns the new raw value and how
 * many raw characters stand before the caret.
 */
export function applyEdit({ before, after, raw, tokens, inputType = '' }) {
  const old = String(before ?? '');
  const next = String(after ?? '');
  let start = 0;
  while (start < old.length && start < next.length && old[start] === next[start]) start += 1;
  let tail = 0;
  while (
    tail < old.length - start &&
    tail < next.length - start &&
    old[old.length - 1 - tail] === next[next.length - 1 - tail]
  ) {
    tail += 1;
  }
  const inserted = next.slice(start, next.length - tail);
  let from = rawBefore(start, tokens);
  let to = rawBefore(old.length - tail, tokens);
  const loose = (inserted.match(SLOT_CHAR) || []).join('');
  const typed = Array.from(inserted).length <= 1 ? loose : readMasked(inserted, tokens.slice(start)) || loose;
  if (!typed && from === to) {
    if (inputType === 'deleteContentBackward' && from > 0) from -= 1;
    else if (inputType === 'deleteContentForward' && to < raw.length) to += 1;
  }
  const joined = raw.slice(0, from) + typed + raw.slice(to);
  const fitted = renderMasked(joined, tokens).raw;
  return { raw: fitted, caret: Math.min(from + typed.length, fitted.length) };
}

/**
 * The caret position in the shown text after `count` raw characters: right
 * after the count-th one, or past the leading literals for none.
 */
export function caretAfter(count, tokens, shown) {
  if (count <= 0) {
    let lead = 0;
    while (tokens[lead]?.literal !== undefined) lead += 1;
    return Math.min(lead, shown.length);
  }
  let seen = 0;
  for (let position = 0; position < shown.length; position += 1) {
    if (tokens[position]?.slot) {
      seen += 1;
      if (seen === count) return position + 1;
    }
  }
  return shown.length;
}

/** The placeholder a mask suggests: its literals with a mark in each slot. */
export function maskPlaceholder(tokens, mark = '_') {
  return tokens.map((token) => (token.literal !== undefined ? token.literal : mark)).join('');
}

/** A keyboard for the slots: digits alone get a number pad. */
export function maskInputMode(tokens) {
  const slots = tokens.filter((token) => token.slot);
  if (slots.length && slots.every((token) => token.slot === SLOTS[9])) return 'numeric';
  return 'text';
}

/**
 * An amount typed freely: digits, either decimal mark, grouping spaces.
 * Returns a number, or null for an empty or unreadable entry, so a stray
 * letter never becomes a price.
 */
export function parseAmount(text, decimalMark = '.') {
  let cleaned = String(text ?? '')
    .replace(/[\s\u00a0\u202f']/g, '')
    .replace(/[^\d.,-]/g, '');
  if (!cleaned || cleaned === '-') return null;
  const marks = cleaned.match(/[.,]/g) || [];
  if (marks.length) {
    const last = Math.max(cleaned.lastIndexOf(','), cleaned.lastIndexOf('.'));
    const head = cleaned.slice(0, last).replace(/[.,]/g, '');
    const tail = cleaned.slice(last + 1);
    // Both marks: the last is the decimal mark. One mark repeated: grouping.
    // One mark once: the locale's decimal mark, or grouping before exactly three digits.
    let decimal;
    if (new Set(marks).size > 1) decimal = true;
    else if (marks.length > 1) decimal = false;
    else decimal = cleaned[last] === decimalMark || tail.length !== 3;
    cleaned = decimal ? `${head}.${tail}` : `${head}${tail}`;
  }
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

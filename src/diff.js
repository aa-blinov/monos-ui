/**
 * A line diff for DiffView: the longest common subsequence of lines, then the
 * unchanged runs folded around the changes. Internal.
 */

/** Past this many cells the middle of two long texts is shown as replaced, not compared line by line. */
const MAX_CELLS = 4_000_000;

function split(text) {
  if (text === '' || text === null || text === undefined) return [];
  return String(text).replace(/\r\n?/g, '\n').split('\n');
}

/**
 * `before` and `after` as a list of lines, each `{ type, text, old, new }`:
 * `equal` lines carry both numbers, `remove` only the old one, `add` only the
 * new one. Within a change, removals come before additions, as in a unified diff.
 */
export function diffLines(before, after) {
  const a = split(before);
  const b = split(after);
  const out = [];
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) {
    out.push({ type: 'equal', text: a[head], old: head + 1, new: head + 1 });
    head += 1;
  }
  let tailA = a.length;
  let tailB = b.length;
  while (tailA > head && tailB > head && a[tailA - 1] === b[tailB - 1]) {
    tailA -= 1;
    tailB -= 1;
  }
  const midA = a.slice(head, tailA);
  const midB = b.slice(head, tailB);

  if (midA.length * midB.length > MAX_CELLS) {
    midA.forEach((text, i) => out.push({ type: 'remove', text, old: head + i + 1, new: null }));
    midB.forEach((text, i) => out.push({ type: 'add', text, old: null, new: head + i + 1 }));
  } else {
    // lengths[i][j]: the common run of midA[i..] and midB[j..], in one flat array.
    const width = midB.length + 1;
    const lengths = new Uint32Array((midA.length + 1) * width);
    for (let i = midA.length - 1; i >= 0; i -= 1) {
      for (let j = midB.length - 1; j >= 0; j -= 1) {
        lengths[i * width + j] =
          midA[i] === midB[j]
            ? lengths[(i + 1) * width + j + 1] + 1
            : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    const removed = [];
    const added = [];
    const flush = () => {
      out.push(...removed.splice(0), ...added.splice(0));
    };
    while (i < midA.length || j < midB.length) {
      if (i < midA.length && j < midB.length && midA[i] === midB[j]) {
        flush();
        out.push({ type: 'equal', text: midA[i], old: head + i + 1, new: head + j + 1 });
        i += 1;
        j += 1;
      } else if (j < midB.length && (i === midA.length || lengths[i * width + j + 1] >= lengths[(i + 1) * width + j])) {
        added.push({ type: 'add', text: midB[j], old: null, new: head + j + 1 });
        j += 1;
      } else {
        removed.push({ type: 'remove', text: midA[i], old: head + i + 1, new: null });
        i += 1;
      }
    }
    flush();
  }

  for (let k = 0; k < a.length - tailA; k += 1) {
    out.push({ type: 'equal', text: a[tailA + k], old: tailA + k + 1, new: tailB + k + 1 });
  }
  return out;
}

/**
 * Folds unchanged runs longer than twice `context`, keeping `context` lines
 * on each side of a change. A fold is `{ type: 'skip', id, lines }`; its id is
 * stable for the same diff, so a host can remember which ones were opened.
 * A null `context` keeps every line.
 */
export function foldUnchanged(lines, context = null, open = new Set()) {
  if (context === null || context === undefined || context < 0) return lines;
  const out = [];
  let run = [];
  const flushRun = (atStart, atEnd) => {
    const keepStart = atStart ? 0 : context;
    const keepEnd = atEnd ? 0 : context;
    if (run.length > keepStart + keepEnd && run.length - keepStart - keepEnd > 1) {
      const hidden = run.slice(keepStart, run.length - keepEnd);
      const id = `skip-${hidden[0].old}`;
      if (open.has(id)) out.push(...run);
      else
        out.push(...run.slice(0, keepStart), { type: 'skip', id, lines: hidden }, ...run.slice(run.length - keepEnd));
    } else out.push(...run);
    run = [];
  };
  let seenChange = false;
  for (const line of lines) {
    if (line.type === 'equal') run.push(line);
    else {
      flushRun(!seenChange, false);
      seenChange = true;
      out.push(line);
    }
  }
  if (run.length) flushRun(!seenChange, true);
  return out;
}

/**
 * Lines side by side for the split view: unchanged lines face themselves, and
 * within a change each removal faces an addition while both last.
 */
export function pairLines(lines) {
  const rows = [];
  let removed = [];
  let added = [];
  const flush = () => {
    const count = Math.max(removed.length, added.length);
    for (let k = 0; k < count; k += 1) rows.push({ left: removed[k] ?? null, right: added[k] ?? null });
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.type === 'remove') removed.push(line);
    else if (line.type === 'add') added.push(line);
    else {
      flush();
      rows.push(line.type === 'skip' ? { skip: line } : { left: line, right: line });
    }
  }
  flush();
  return rows;
}

/** How many lines were added and removed. */
export function diffStats(lines) {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.type === 'add') added += 1;
    else if (line.type === 'remove') removed += 1;
  }
  return { added, removed };
}

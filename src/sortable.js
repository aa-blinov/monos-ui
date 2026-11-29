/**
 * Drag-and-drop ordering shared by `SortableList` and `KanbanBoard`. It is kept
 * out of `src/index.js`: a host reaches for the components, not for these.
 *
 * The drag runs on pointer events rather than the HTML5 drag API, which never
 * fires for a finger on most mobile browsers and draws a ghost the page cannot
 * style. A press becomes a drag after a few pixels of travel; on touch, unless
 * the press starts on a dedicated handle, it waits for a long press, so a
 * swipe across the list still scrolls the page.
 */

/** Pixels a pointer travels before a press counts as a drag rather than a click. */
export const DRAG_THRESHOLD = 4;

/** How long a finger rests before a row lifts, when the row itself is the handle. */
export const LONG_PRESS = 250;

// The band near a scroll container's edge that scrolls it, and the fastest step per frame.
const EDGE = 48;
const MAX_SPEED = 18;

/** A copy of `list` with the entry at `from` moved to `to`. */
export function moveItem(list, from, to) {
  const next = list.slice();
  const [entry] = next.splice(from, 1);
  next.splice(to, 0, entry);
  return next;
}

export function defaultKey(item) {
  return item?.id ?? item;
}

export function defaultItemLabel(item) {
  return item?.label ?? item?.title ?? String(item);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * The box an element occupies in the layout, ignoring any transform. A row that
 * is still gliding to its new place under FLIP reports a moving rectangle, and
 * measuring that would make the drop target flicker as the rows animate.
 */
export function layoutRect(element) {
  const parent = element.offsetParent;
  if (!parent) return element.getBoundingClientRect();
  const base = parent.getBoundingClientRect();
  const left = base.left + parent.clientLeft + element.offsetLeft - parent.scrollLeft;
  const top = base.top + parent.clientTop + element.offsetTop - parent.scrollTop;
  return {
    left,
    top,
    width: element.offsetWidth,
    height: element.offsetHeight,
    right: left + element.offsetWidth,
    bottom: top + element.offsetHeight,
  };
}

/**
 * The index the dragged entry would take among `elements` (in list order). The
 * entry at `skip` is the dragged one, or -1 when it belongs to another list.
 * Each row the centre of the dragged box has passed counts once; a row that
 * makes room jumps by the dragged row's size, so the answer does not flip back
 * on the next move. In a right-to-left row the later entries sit to the left,
 * so `rtl` counts the rows the centre has passed leftwards.
 */
export function slotIndex(elements, skip, point, horizontal = false, rtl = false) {
  let index = 0;
  elements.forEach((element, position) => {
    if (position === skip) return;
    const rect = layoutRect(element);
    const middle = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    const at = horizontal ? point.x : point.y;
    if (horizontal && rtl ? at < middle : at > middle) index += 1;
  });
  return index;
}

/** The index of the box in `elements` under `x` (or `y`), or the nearest one. */
export function nearestIndex(elements, point, horizontal = true) {
  let best = -1;
  let distance = Infinity;
  elements.forEach((element, index) => {
    const rect = element.getBoundingClientRect();
    const start = horizontal ? rect.left : rect.top;
    const end = horizontal ? rect.right : rect.bottom;
    const at = horizontal ? point.x : point.y;
    const away = at < start ? start - at : at > end ? at - end : 0;
    if (away < distance) {
      distance = away;
      best = index;
    }
  });
  return best;
}

function scrolls(element, axis) {
  const style = getComputedStyle(element);
  const overflow = axis === 'y' ? style.overflowY : style.overflowX;
  if (!/(auto|scroll|overlay)/.test(overflow)) return false;
  return axis === 'y' ? element.scrollHeight > element.clientHeight : element.scrollWidth > element.clientWidth;
}

/** The nearest ancestor that scrolls along `axis`, or the page. */
export function scrollParent(node, axis = 'y') {
  for (let element = node?.parentElement; element; element = element.parentElement) {
    if (element === document.body || element === document.documentElement) break;
    if (scrolls(element, axis)) return element;
  }
  return document.scrollingElement || document.documentElement;
}

function speed(at, start, end) {
  if (at < start + EDGE) return -Math.ceil(MAX_SPEED * clamp((start + EDGE - at) / EDGE, 0, 1));
  if (at > end - EDGE) return Math.ceil(MAX_SPEED * clamp((at - end + EDGE) / EDGE, 0, 1));
  return 0;
}

function edges(scroller) {
  const page = scroller === document.scrollingElement || scroller === document.documentElement;
  return page
    ? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
    : scroller.getBoundingClientRect();
}

// Scrolls whatever is under the pointer when it nears an edge; true when anything moved.
function autoScroll(point, fallback) {
  const under = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(point.x, point.y) : null;
  const from = under || fallback;
  let moved = false;
  for (const axis of ['y', 'x']) {
    const scroller = scrollParent(from, axis);
    const box = edges(scroller);
    const step = axis === 'y' ? speed(point.y, box.top, box.bottom) : speed(point.x, box.left, box.right);
    if (!step) continue;
    const before = axis === 'y' ? scroller.scrollTop : scroller.scrollLeft;
    if (axis === 'y') scroller.scrollTop += step;
    else scroller.scrollLeft += step;
    if ((axis === 'y' ? scroller.scrollTop : scroller.scrollLeft) !== before) moved = true;
  }
  return moved;
}

// The lifted copy lives inside the component, not the body, so it keeps the
// theme variables of a themed subtree. A transformed ancestor would offset a
// fixed box, so the copy is measured once in place and corrected.
function makeGhost(source, rect, host, className) {
  const ghost = source.cloneNode(true);
  ghost.removeAttribute('id');
  for (const node of ghost.querySelectorAll('[id]')) node.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  if (className) ghost.className = `${source.className} ${className}`;
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    boxSizing: 'border-box',
    pointerEvents: 'none',
    listStyle: 'none',
  });
  (host || document.body).appendChild(ghost);
  const placed = ghost.getBoundingClientRect();
  if (placed.left !== rect.left || placed.top !== rect.top) {
    ghost.style.left = `${2 * rect.left - placed.left}px`;
    ghost.style.top = `${2 * rect.top - placed.top}px`;
  }
  return ghost;
}

/**
 * Follows one press from `pointerdown` to its end. Nothing happens until the
 * press becomes a drag; then `onStart()` runs, `onMove({ pointer, center })`
 * runs on every move and every auto-scroll step (`center` is the middle of the
 * lifted copy), and the drag ends in `onDrop()` or, on Escape or a cancelled
 * pointer, `onCancel()`. Returns `{ cancel }` to end a press from outside.
 *
 * `source` is the row that lifts, `host` the element that holds the lifted
 * copy, `immediate` skips the long press on touch (a handle that sets
 * `touch-action: none`), and `ghostClass` styles the copy.
 */
export function pressDrag(
  event,
  { source, host, immediate = false, ghostClass = '', onStart, onMove, onDrop, onCancel },
) {
  const id = event.pointerId;
  const target = event.currentTarget;
  const start = { x: event.clientX ?? 0, y: event.clientY ?? 0 };
  const waits = event.pointerType === 'touch' && !immediate;
  let last = start;
  let active = false;
  let done = false;
  let timer = null;
  let frame = 0;
  let ghost = null;
  let rect = null;
  let offset = { x: 0, y: 0 };
  const restore = {};

  function report() {
    if (!active) return;
    if (ghost) ghost.style.translate = `${last.x - start.x}px ${last.y - start.y}px`;
    onMove?.({
      pointer: last,
      center: { x: last.x - offset.x + rect.width / 2, y: last.y - offset.y + rect.height / 2 },
    });
  }

  function step() {
    frame = requestAnimationFrame(step);
    if (autoScroll(last, source)) report();
  }

  function begin() {
    if (active || done) return;
    active = true;
    clearTimeout(timer);
    rect = source.getBoundingClientRect();
    offset = { x: start.x - rect.left, y: start.y - rect.top };
    ghost = makeGhost(source, rect, host, ghostClass);
    // A drag is not a selection, and the cursor should read as grabbing wherever it goes.
    window.getSelection?.()?.removeAllRanges();
    restore.cursor = document.body.style.cursor;
    restore.select = document.body.style.userSelect;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
    onStart?.();
    report();
    if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(step);
  }

  function stop() {
    done = true;
    clearTimeout(timer);
    if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancelled);
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('touchmove', block);
    window.removeEventListener('contextmenu', block, true);
    target?.removeEventListener?.('touchmove', block);
    ghost?.remove();
    ghost = null;
    if (active) {
      document.body.style.cursor = restore.cursor ?? '';
      document.body.style.userSelect = restore.select ?? '';
    }
  }

  function move(next) {
    if (next.pointerId !== id) return;
    last = { x: next.clientX, y: next.clientY };
    if (!active) {
      if (!(Math.hypot(last.x - start.x, last.y - start.y) > DRAG_THRESHOLD)) return;
      // A finger that travels before the long press is scrolling the page.
      if (waits) return stop();
      begin();
    }
    next.preventDefault?.();
    report();
  }

  // The click that follows a mouse release would otherwise reach whatever the row holds.
  function swallowClick() {
    const swallow = (click) => {
      click.stopPropagation();
      click.preventDefault();
    };
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, true), 0);
  }

  function up(next) {
    if (next.pointerId !== id) return;
    const was = active;
    stop();
    if (was) {
      swallowClick();
      onDrop?.();
    }
  }

  function cancelled(next) {
    if (next.pointerId !== id) return;
    const was = active;
    stop();
    if (was) onCancel?.();
  }

  function key(next) {
    if (!active || next.key !== 'Escape') return;
    next.preventDefault();
    next.stopPropagation();
    stop();
    onCancel?.();
  }

  // Once a row has lifted, the finger moves it instead of the page. The listener
  // also sits on the pressed node, because a touch keeps targeting it even after
  // a move to another column has taken it out of the document.
  function block(next) {
    if (active && next.cancelable) next.preventDefault();
  }

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancelled);
  window.addEventListener('keydown', key, true);
  window.addEventListener('touchmove', block, { passive: false });
  window.addEventListener('contextmenu', block, true);
  target?.addEventListener?.('touchmove', block, { passive: false });
  if (waits) timer = setTimeout(begin, LONG_PRESS);

  return {
    // A component torn down mid-drag passes false: there is nothing left to restore.
    cancel(notify = true) {
      const was = active;
      stop();
      if (was && notify) onCancel?.();
    },
  };
}

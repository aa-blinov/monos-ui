/**
 * One scroll lock for the whole page, shared by every overlay. Each overlay
 * used to remember the body's overflow on its own, so a Modal over a Drawer
 * would hand scrolling back to the page when either closed. A counter here
 * keeps the page still until the last overlay lets go.
 *
 * Hiding the overflow also hides a scrollbar that takes space (a classic one,
 * or the 6px one `base.css` draws, which takes space even on a Mac), and the
 * page would grow by its width and jump sideways under the overlay. While
 * locked, the body is padded by that width on the side the scrollbar was on.
 * A page whose scrollbar takes no space is padded by nothing, so it does not
 * jump the other way. (`scrollbar-gutter` would be neater, but Chrome reserves
 * no gutter for a scrollbar styled with ::-webkit-scrollbar.)
 */
let holders = 0;
let saved = null;

// Which side the page scrollbar is on: a fixed box spans the viewport less the
// scrollbar, so a gap at its left edge means the scrollbar is there (some
// browsers move it left in right-to-left pages, some do not).
function scrollbarOnLeft() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;right:0;height:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const left = probe.getBoundingClientRect().left;
  probe.remove();
  return left > 0;
}

export function lockScroll() {
  if (typeof document === 'undefined') return;
  if (holders === 0) {
    const { body } = document;
    const width = document.documentElement.clientWidth;
    // Without layout (a test DOM) the root measures 0 and there is no scrollbar.
    const gap = width > 0 ? window.innerWidth - width : 0;
    saved = { overflow: body.style.overflow, padding: null };
    if (gap > 0) {
      const side = scrollbarOnLeft() ? 'paddingLeft' : 'paddingRight';
      saved.padding = { side, value: body.style[side] };
      const current = parseFloat(window.getComputedStyle(body)[side]) || 0;
      body.style[side] = `${current + gap}px`;
    }
    body.style.overflow = 'hidden';
  }
  holders += 1;
}

export function unlockScroll() {
  if (typeof document === 'undefined' || holders === 0) return;
  holders -= 1;
  if (holders === 0 && saved) {
    document.body.style.overflow = saved.overflow;
    if (saved.padding) document.body.style[saved.padding.side] = saved.padding.value;
    saved = null;
  }
}

/**
 * An action for an overlay's outermost element. The page stays locked until
 * that element leaves the document, after its exit transitions: unlocking when
 * `open` turns false gave the scrollbar back while the overlay still faded out,
 * and the fixed overlay narrowed by the scrollbar's width under the eye.
 */
export function scrollLock(_node, enabled = true) {
  let locked = false;
  if (enabled) {
    lockScroll();
    locked = true;
  }
  return {
    update(next = true) {
      if (next && !locked) {
        lockScroll();
        locked = true;
      } else if (!next && locked) {
        unlockScroll();
        locked = false;
      }
    },
    destroy() {
      if (locked) unlockScroll();
    },
  };
}

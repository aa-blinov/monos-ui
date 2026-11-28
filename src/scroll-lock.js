/**
 * One scroll lock for the whole page, shared by every overlay. Each overlay
 * used to remember the body's overflow on its own, so a Modal over a Drawer
 * would hand scrolling back to the page when either closed. A counter here
 * keeps the page still until the last overlay lets go.
 */
let holders = 0;
let previous = '';

export function lockScroll() {
  if (typeof document === 'undefined') return;
  if (holders === 0) {
    previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  holders += 1;
}

export function unlockScroll() {
  if (typeof document === 'undefined' || holders === 0) return;
  holders -= 1;
  if (holders === 0) document.body.style.overflow = previous;
}

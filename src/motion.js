/**
 * The kit's motion, in one place. Every overlay, disclosure and list in the kit
 * moves with these, so a menu, a popover and a palette feel like one product.
 * The numbers follow tokens.css; Svelte transitions run in JavaScript and
 * cannot read a CSS variable per frame, so they are mirrored here.
 *
 *   <div in:pop={{ side: 'bottom' }} out:pop>…</div>       a menu under its trigger
 *   <div in:rise out:rise>…</div>                          a dialog
 *   <div in:fade out:fade>…</div>                          a backdrop
 *   <li in:collapse out:collapse>…</li>                    a tree branch
 *   {#each items as item (item.id)}<li animate:listFlip>…  a list that reorders
 *
 * With `prefers-reduced-motion: reduce` every transition here has no duration:
 * the state still changes, nothing travels.
 */
import { flip } from 'svelte/animate';
import { crossfade, slide } from 'svelte/transition';

// enter = --ui-duration-fast, base = --ui-duration-base, exit = --ui-duration-exit.
export const DURATION = { enter: 150, base: 200, exit: 110 };

/** A cubic Bézier easing, the same maths a browser uses for `cubic-bezier()`. */
export function cubicBezier(x1, y1, x2, y2) {
  const a = (p1, p2) => 1 - 3 * p2 + 3 * p1;
  const b = (p1, p2) => 3 * p2 - 6 * p1;
  const c = (p1) => 3 * p1;
  const at = (t, p1, p2) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
  const slope = (t, p1, p2) => 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1);
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const error = at(t, x1, x2) - x;
      if (Math.abs(error) < 1e-5) break;
      const d = slope(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      t -= error / d;
    }
    return at(Math.min(1, Math.max(0, t)), y1, y2);
  };
}

// The same curves as CSS strings, for the Web Animations API.
export const EASE_CSS = {
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
};

export const EASE = {
  out: cubicBezier(0.16, 1, 0.3, 1),
  in: cubicBezier(0.4, 0, 1, 1),
  inOut: cubicBezier(0.65, 0, 0.35, 1),
};

/**
 * True when the person asked for less motion, and also where there is no
 * `matchMedia` at all (a test runner, a server render): there is nobody to
 * watch the motion, so it should not hold up the DOM.
 */
export function reducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Components use `in:` and `out:`, never `transition:`: a `transition:`
 * directive is asked once with direction 'both', and Svelte 4 reuses a deferred
 * answer for every later run, so the exit could never get its own timing.
 * 'both' is read as an entrance.
 */
function directional(build) {
  return (node, params = {}, options = {}) => build(node, params, options.direction === 'out' ? 'out' : 'in');
}

function timing(direction, enter = DURATION.enter) {
  if (reducedMotion()) return { duration: 0, easing: EASE.out };
  return direction === 'out' ? { duration: DURATION.exit, easing: EASE.in } : { duration: enter, easing: EASE.out };
}

const ORIGIN = { bottom: 'top', top: 'bottom', right: 'left', left: 'right', point: 'top left' };

/**
 * A floating panel growing out of what opened it. `side` is where the panel
 * sits relative to its trigger (`bottom` for a menu below a button); `point`
 * grows from the top-left corner, for a context menu at the pointer.
 */
// The individual `translate` and `scale` properties leave `transform` to
// whoever owns it: a Tailwind centring class, or the offset Svelte gives an item
// that leaves a keyed list.
export const pop = directional((node, { side = 'bottom', distance = 4, scale = 0.96 }, direction) => {
  const { duration, easing } = timing(direction);
  const dx = side === 'right' ? -distance : side === 'left' ? distance : 0;
  const dy = side === 'bottom' ? -distance : side === 'top' ? distance : side === 'point' ? -distance / 2 : 0;
  node.style.transformOrigin = ORIGIN[side] || 'center';
  return {
    duration,
    easing,
    css: (t, u) => `opacity: ${t}; translate: ${dx * u}px ${dy * u}px; scale: ${scale + (1 - scale) * t};`,
  };
});

/** A dialog arriving: it lifts a few pixels and settles. */
export const rise = directional((node, { distance = 8, scale = 0.97 }, direction) => {
  const { duration, easing } = timing(direction, DURATION.base);
  return {
    duration,
    easing,
    css: (t, u) => `opacity: ${t}; translate: 0 ${distance * u}px; scale: ${scale + (1 - scale) * t};`,
  };
});

/** A backdrop or a quiet part appearing. */
export const fade = directional((node, _params, direction) => {
  const { duration, easing } = timing(direction, DURATION.base);
  return { duration, easing, css: (t) => `opacity: ${t}` };
});

/** A panel opening to its own height, for an accordion or a tree branch. */
export const collapse = directional((node, params, direction) => {
  const { duration, easing } = timing(direction, DURATION.base);
  return slide(node, { duration, easing: direction === 'out' ? EASE.inOut : easing, ...params });
});

/** Items of a keyed list gliding to their new places when one is added or removed. */
export function listFlip(node, rects, params = {}) {
  return flip(node, rects, { duration: reducedMotion() ? 0 : DURATION.base, easing: EASE.inOut, ...params });
}

/** A drawer or a sheet sliding in from the edge it is attached to. */
// A sheet dragged part of the way down leaves from where the finger let go,
// not from its resting place.
export const sheet = directional((node, { side = 'right' }, direction) => {
  const duration = reducedMotion() ? 0 : direction === 'out' ? 260 : 340;
  const easing = cubicBezier(0.32, 0.72, 0, 1);
  const axis = side === 'bottom' || side === 'top' ? 'Y' : 'X';
  const sign = side === 'left' || side === 'top' ? -1 : 1;
  let offset = 0;
  if (direction === 'out' && typeof DOMMatrixReadOnly !== 'undefined') {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
    offset = axis === 'Y' ? matrix.m42 : matrix.m41;
  }
  return {
    duration,
    easing,
    css: (t, u) => `transform: translate${axis}(calc(${offset * t}px + ${sign * u * 100}%));`,
  };
});

/**
 * An action that animates a panel whose `hidden` attribute stays in the markup,
 * so server-rendered HTML and assistive technology always see the real state:
 *
 *   <div hidden={!open} use:disclosure={open}>…</div>
 *
 * Opening grows the height from wherever it is; closing shows the panel for the
 * length of the exit, inert so nothing inside takes focus, then lets `hidden`
 * stand again. A panel should keep its padding on an inner element, or its
 * height cannot reach zero.
 */
export function disclosure(node, open) {
  let current = Boolean(open);
  let running = null;

  function settle(next) {
    node.style.overflow = '';
    node.inert = false;
    node.hidden = !next;
    running = null;
  }

  function run(next) {
    if (reducedMotion() || typeof node.animate !== 'function') return;
    // Svelte has already written `hidden` by the time an action updates, so the
    // panel is shown again before it is measured; a reversal mid-way starts from
    // the height on screen, not from an end.
    const reversing = Boolean(running);
    const onScreen = reversing ? getComputedStyle(node).height : null;
    running?.cancel();
    node.hidden = false;
    const from = reversing ? onScreen : next ? '0px' : `${node.scrollHeight}px`;
    node.inert = !next;
    node.style.overflow = 'hidden';
    const to = next ? `${node.scrollHeight}px` : '0px';
    running = node.animate(
      [
        { height: from, opacity: next ? 0 : 1 },
        { height: to, opacity: next ? 1 : 0 },
      ],
      {
        duration: next ? DURATION.base : DURATION.exit + 40,
        easing: next ? EASE_CSS.out : EASE_CSS.inOut,
      },
    );
    running.onfinish = () => settle(next);
  }

  return {
    update(next) {
      next = Boolean(next);
      if (next === current) return;
      current = next;
      run(next);
    },
    destroy() {
      running?.cancel();
    },
  };
}

/** The same entrance as `pop`, for an element made outside Svelte (the tooltip). */
export function animateElement(element, { side = 'bottom', distance = 4, scale = 0.96 } = {}) {
  if (reducedMotion() || typeof element.animate !== 'function') return null;
  const dy = side === 'top' ? distance : -distance;
  return element.animate(
    [
      { opacity: 0, transform: `translateY(${dy}px) scale(${scale})` },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ],
    { duration: DURATION.enter, easing: EASE_CSS.out },
  );
}

/**
 * A marker that glides between choices: the underline of the current tab, the
 * plate behind the chosen segment. Each component makes its own pair, so two
 * tab rows on one page never trade markers.
 *
 *   const { send, receive } = createIndicator();
 *   {#if active}<span in:receive={{ key: 'marker' }} out:send={{ key: 'marker' }} />{/if}
 */
export function createIndicator() {
  const [send, receive] = crossfade({
    duration: () => (reducedMotion() ? 0 : DURATION.base),
    easing: EASE.inOut,
    fallback: (node) => fade(node, {}, { direction: 'in' }),
  });
  return { send, receive };
}

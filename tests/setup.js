import { VERSION } from 'svelte/compiler';

// jsdom paints no frames, so a Svelte transition would wait for its end
// forever and leave its element in the document. Here motion finishes at once,
// the way it does for a person who prefers reduced motion. A test that checks
// an overlay is gone waits for that, as a person would. The suite runs on the
// Svelte the repository develops on and, in CI, on Svelte 4 as well.
if (VERSION.startsWith('4.')) {
  // Svelte 4 drives transitions from its own frame loop. Every frame comes on
  // the next microtask with a time past any transition's end. A resolved
  // promise, not queueMicrotask: fake timers replace the latter.
  const { set_raf } = await import('svelte/internal');
  set_raf((callback) => Promise.resolve().then(() => callback(Number.POSITIVE_INFINITY)));
} else if (typeof Element !== 'undefined' && typeof Element.prototype.animate !== 'function') {
  // Svelte 5 hands transitions to the Web Animations API, which jsdom lacks.
  // Each animation ends on the next microtask, at its last keyframe.
  Element.prototype.animate = function animate() {
    const animation = {
      currentTime: 0,
      playState: 'running',
      effect: null,
      onfinish: null,
      cancel() {
        animation.playState = 'idle';
      },
      finish() {
        if (animation.playState !== 'running') return;
        animation.playState = 'finished';
        animation.onfinish?.();
      },
    };
    animation.finished = Promise.resolve().then(() => {
      animation.finish();
      return animation;
    });
    return animation;
  };
  // Svelte 5 asks for running animations before it measures an `animate:` move.
  Element.prototype.getAnimations ??= () => [];
}

// Svelte 5 measures `bind:clientWidth` and its kin with a ResizeObserver, which
// jsdom lacks; it lays nothing out, so an observer that never fires is honest.
globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// A browser will not focus an element inside a hidden box; jsdom does, which
// once hid a menu that opened without moving focus. Without stylesheets the
// kit's own hiding classes and the `hidden` attribute stand for the CSS.
// A server-rendering test runs without a DOM, so there is nothing to patch.
if (typeof HTMLElement !== 'undefined') {
  const nativeFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function focus(options) {
    if (this.closest('.invisible, .hidden, [hidden]')) return;
    nativeFocus.call(this, options);
  };
}

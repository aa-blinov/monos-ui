import { set_raf } from 'svelte/internal';

// jsdom paints no frames, so a Svelte transition would wait for its end
// forever and leave its element in the document. Here every frame comes on the
// next microtask and reports a time past any transition's end, so motion
// finishes at once, the way it does for a person who prefers reduced motion.
// A test that checks an overlay is gone waits for that, as a person would.
// A resolved promise, not queueMicrotask: fake timers replace the latter.
set_raf((callback) => Promise.resolve().then(() => callback(Number.POSITIVE_INFINITY)));

// A browser will not focus an element inside a hidden box; jsdom does, which
// once hid a menu that opened without moving focus. Without stylesheets the
// kit's own hiding classes and the `hidden` attribute stand for the CSS.
const nativeFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function focus(options) {
  if (this.closest('.invisible, .hidden, [hidden]')) return;
  nativeFocus.call(this, options);
};

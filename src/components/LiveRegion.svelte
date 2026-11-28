<script>
  /**
   * An announcer for changes a screen reader would otherwise miss: "Saved",
   * "3 results", "Upload failed". Render it once, early, and change `message`;
   * a live region only speaks about changes made after it is in the page.
   *
   * `politeness` is `polite` (waits for a pause, role `status`) or `assertive`
   * (interrupts, role `alert`); keep assertive for errors.
   *
   * Setting the same text twice still speaks twice: the region is emptied and
   * refilled after a short delay, and the text alternates a trailing invisible
   * space so the reader sees a real change. A prop set to an equal string does
   * not reach the component, so to repeat a message either change `key` or
   * call the exported `announce(text)` through `bind:this`.
   *
   * `clearAfter` (ms) empties the region once it has spoken, so a stale message
   * is not found later while reading the page; 0 keeps it. `visible` shows the
   * text as a quiet line instead of hiding it.
   */
  import { onDestroy } from 'svelte';

  export let message = '';
  export let politeness = 'polite';
  export let clearAfter = 5000;
  export let key = undefined;
  export let visible = false;

  let className = '';
  export { className as class };

  let text = '';
  let flip = false;
  let fillTimer = null;
  let clearTimer = null;

  // Readers ignore a region whose text is replaced in the same tick, so the gap is deliberate.
  export function announce(next = message) {
    clearTimeout(fillTimer);
    clearTimeout(clearTimer);
    text = '';
    if (!next) return;
    fillTimer = setTimeout(() => {
      flip = !flip;
      text = `${next}${flip ? ' ' : ''}`;
      if (clearAfter > 0) clearTimer = setTimeout(() => (text = ''), clearAfter);
    }, 60);
  }

  function queue(next, _key) {
    announce(next);
  }

  $: queue(message, key);

  onDestroy(() => {
    clearTimeout(fillTimer);
    clearTimeout(clearTimer);
  });
</script>

<div
  role={politeness === 'assertive' ? 'alert' : 'status'}
  aria-live={politeness === 'assertive' ? 'assertive' : 'polite'}
  aria-atomic="true"
  class="{visible ? 'text-xs text-ink-soft' : 'sr-only'} {className}"
>
  {text}
</div>

<script>
  /**
   * A scrolling region that shows there is more. The scrolling is the
   * browser's own (wheel, touch, keyboard, momentum); the kit adds a thin
   * scrollbar and a soft fade at any edge that still hides content, so a
   * clipped list never looks finished.
   *
   * orientation: vertical | horizontal | both
   *
   * The region is focusable when it can scroll, so a keyboard can reach and
   * scroll it; give it a `label` then.
   */
  import { onDestroy, onMount } from 'svelte';
  import { isRtl } from '../floating.js';

  export let orientation = 'vertical';
  export let maxHeight = '';
  export let label = '';
  export let fade = 24;

  let className = '';
  export { className as class };

  let viewport;
  let edges = { top: false, bottom: false, left: false, right: false };
  let scrollable = false;
  let observer;
  let mutations;

  function measure() {
    if (!viewport) return;
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = viewport;
    // Right-to-left text scrolls from 0 towards negative numbers, from the right.
    const fromStart = Math.abs(scrollLeft);
    const before = fromStart > 1;
    const after = fromStart + clientWidth < scrollWidth - 1;
    const rtl = isRtl(viewport);
    edges = {
      top: scrollTop > 1,
      bottom: scrollTop + clientHeight < scrollHeight - 1,
      left: rtl ? after : before,
      right: rtl ? before : after,
    };
    scrollable = scrollHeight > clientHeight + 1 || scrollWidth > clientWidth + 1;
  }

  onMount(() => {
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(measure);
    observer.observe(viewport);
    for (const child of viewport.children) observer.observe(child);
    // Rows that arrive later (a fetch, a growing list) change the scroll height
    // without resizing the viewport; they are watched and measured too.
    if (typeof MutationObserver !== 'undefined') {
      mutations = new MutationObserver(() => {
        for (const child of viewport.children) observer.observe(child);
        measure();
      });
      mutations.observe(viewport, { childList: true, subtree: true, characterData: true });
    }
  });

  onDestroy(() => {
    observer?.disconnect();
    mutations?.disconnect();
  });

  $: vertical = orientation !== 'horizontal';
  $: horizontal = orientation !== 'vertical';
  // A mask fades the content itself, so it works over any background.
  $: mask = (() => {
    const layers = [];
    if (vertical)
      layers.push(
        `linear-gradient(to bottom, ${edges.top ? 'transparent' : 'black'}, black ${fade}px, black calc(100% - ${fade}px), ${edges.bottom ? 'transparent' : 'black'})`,
      );
    if (horizontal)
      layers.push(
        `linear-gradient(to right, ${edges.left ? 'transparent' : 'black'}, black ${fade}px, black calc(100% - ${fade}px), ${edges.right ? 'transparent' : 'black'})`,
      );
    return layers.join(', ');
  })();
</script>

<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  bind:this={viewport}
  role={scrollable ? 'region' : undefined}
  aria-label={scrollable && label ? label : undefined}
  tabindex={scrollable ? 0 : undefined}
  class="ui-scroll-area outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] {vertical
    ? 'overflow-y-auto'
    : 'overflow-y-hidden'} {horizontal ? 'overflow-x-auto' : 'overflow-x-hidden'} {className}"
  style="{maxHeight ? `max-height: ${maxHeight};` : ''} -webkit-mask-image: {mask}; mask-image: {mask}; {vertical &&
  horizontal
    ? '-webkit-mask-composite: source-in; mask-composite: intersect;'
    : ''}"
  on:scroll={measure}
>
  <slot />
</div>

<style>
  .ui-scroll-area {
    scrollbar-width: thin;
    scrollbar-color: var(--ui-line-strong) transparent;
    overscroll-behavior: contain;
  }
  .ui-scroll-area::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  .ui-scroll-area::-webkit-scrollbar-thumb {
    background: var(--ui-line-strong);
    border-radius: var(--ui-radius);
    border: 2px solid transparent;
    background-clip: content-box;
  }
  .ui-scroll-area::-webkit-scrollbar-track {
    background: transparent;
  }
</style>

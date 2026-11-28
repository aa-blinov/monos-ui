<script>
  /**
   * A long list that only draws what is on screen. Every row has the same
   * height, `itemHeight` in pixels, so the position of any row is arithmetic
   * and ten thousand items cost as much as twenty. `overscan` rows are drawn
   * above and below the window so a fast scroll does not show blank space.
   *
   * `height` is the viewport height: a number of pixels or any CSS length.
   * The viewport measures itself and follows resizes through ResizeObserver
   * where the browser has it; until it can measure, a pixel `height` is used.
   *
   * Rows come from the default slot with `let:item` and `let:index`. It is a
   * list, and each row carries `aria-setsize` and `aria-posinset`, so a screen
   * reader says "4,031 of 10,000" for the rows in the page. It is not a
   * listbox: a choice with selection belongs to Select or Combobox.
   * `getKey(item, index)` keeps rows stable while scrolling.
   *
   * A row that holds focus stays in the page when it scrolls out of the window,
   * so focus is never dropped to the body. Rows far outside the window do not
   * exist, so Tab and a screen reader's reading cursor reach only the drawn
   * ones; the list itself is a named region the keyboard can scroll.
   *
   * `scrollToIndex(index, align)` is exported for `bind:this`; `align` is
   * `start`, `center`, `end` or `auto` (the least movement that shows the row).
   * The viewport is focusable so the arrow and page keys scroll it.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';

  export let items = [];
  export let itemHeight = 36;
  export let height = 320;
  export let overscan = 4;
  export let label = '';
  export let getKey = (item, index) => item?.id ?? index;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let viewport;
  let scrollTop = 0;
  let measured = 0;
  let observer = null;

  $: cssHeight = typeof height === 'number' ? `${height}px` : height;
  $: fallbackHeight =
    typeof height === 'number' ? height : /^\d+(\.\d+)?px$/.test(String(height)) ? parseFloat(height) : 320;
  $: viewportHeight = measured || fallbackHeight;
  $: total = items.length * itemHeight;
  $: start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  $: end = Math.min(items.length, Math.ceil((scrollTop + viewportHeight) / itemHeight) + overscan);
  let focusedIndex = null;
  $: visible = (() => {
    const rows = items.slice(start, end).map((item, offset) => ({ item, index: start + offset }));
    // The focused row stays drawn wherever the window is, so focus survives a scroll.
    if (focusedIndex !== null && focusedIndex < items.length && (focusedIndex < start || focusedIndex >= end)) {
      const row = { item: items[focusedIndex], index: focusedIndex };
      if (focusedIndex < start) rows.unshift(row);
      else rows.push(row);
    }
    return rows;
  })();

  function onFocusIn(event) {
    const row = event.target.closest?.('[data-row]');
    if (row) focusedIndex = Number(row.dataset.row);
  }

  function onFocusOut(event) {
    if (!viewport?.contains(event.relatedTarget)) focusedIndex = null;
  }
  $: if (scrollTop > Math.max(0, total - viewportHeight)) scrollTop = Math.max(0, total - viewportHeight);

  // The range is worked out here, not read from the reactive values, which
  // only catch up on the next flush and would describe the previous scroll.
  function onScroll() {
    scrollTop = viewport.scrollTop;
    const first = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const last = Math.min(items.length, Math.ceil((scrollTop + viewportHeight) / itemHeight) + overscan);
    dispatch('scroll', { scrollTop, start: first, end: last });
  }

  export function scrollToIndex(index, align = 'auto') {
    if (!items.length) return;
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const top = clamped * itemHeight;
    const bottom = top + itemHeight;
    let next = scrollTop;
    if (align === 'start') next = top;
    else if (align === 'end') next = bottom - viewportHeight;
    else if (align === 'center') next = top - (viewportHeight - itemHeight) / 2;
    else if (top < scrollTop) next = top;
    else if (bottom > scrollTop + viewportHeight) next = bottom - viewportHeight;
    next = Math.max(0, Math.min(Math.max(0, total - viewportHeight), next));
    // Some environments never fire scroll for a programmatic change, so the window moves here too.
    scrollTop = next;
    if (viewport) viewport.scrollTop = next;
  }

  onMount(() => {
    if (viewport.clientHeight) measured = viewport.clientHeight;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        if (viewport?.clientHeight) measured = viewport.clientHeight;
      });
      observer.observe(viewport);
    }
  });

  onDestroy(() => observer?.disconnect());
</script>

<!-- A scroll region with no focusable rows needs its own tab stop to be scrolled by keyboard. -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  bind:this={viewport}
  tabindex="0"
  role="region"
  aria-label={label || undefined}
  on:focusin={onFocusIn}
  on:focusout={onFocusOut}
  class="relative overflow-y-auto overscroll-contain rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] {className}"
  style="height: {cssHeight}"
  on:scroll={onScroll}
>
  <div role="list" class="relative w-full" style="height: {total}px">
    {#each visible as row (getKey(row.item, row.index))}
      <div
        role="listitem"
        data-row={row.index}
        aria-setsize={items.length}
        aria-posinset={row.index + 1}
        class="absolute inset-x-0 overflow-hidden"
        style="top: {row.index * itemHeight}px; height: {itemHeight}px"
      >
        <slot item={row.item} index={row.index} />
      </div>
    {/each}
  </div>
</div>

<script context="module">
  let windowLocks = 0;
</script>

<script>
  /**
   * A scrolling box that refreshes when a finger pulls its top down past
   * `threshold` pixels and lets go. The pull follows the finger less and less,
   * up to `max`. A Spinner holds the place while it works, and a screen reader
   * hears `refreshingLabel` and then `doneLabel`.
   *
   * The host either answers the `refresh` event and sets `refreshing` (bindable)
   * back to false when it is done, or passes `onRefresh`, a function returning a
   * promise, and the box waits for it. `refresh()` starts the same thing from
   * code: a pull is a gesture, so give a person a button that calls it too.
   *
   * Only touch pulls. A mouse or a trackpad scrolls as always, and the box
   * keeps the browser's own pull and bounce out of the way
   * (`overscroll-behavior-y: contain`). The box scrolls itself: give it a
   * height with `class` or `height`. `label` names it as a region.
   *
   * With `windowScroll` the page scrolls itself and the box is left out: the
   * component wraps the page content, watches the window at its top, and
   * holds the browser's own pull back while it is mounted. Use it when the
   * page scroll is the window's and its place is restored by the host.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import Spinner from './Spinner.svelte';

  export let refreshing = false;
  export let onRefresh = null;
  export let threshold = 64;
  export let max = 120;
  export let height = '';
  export let label = '';
  export let pullLabel = 'Pull to refresh';
  export let releaseLabel = 'Release to refresh';
  export let refreshingLabel = 'Refreshing';
  export let doneLabel = 'Updated';
  export let disabled = false;
  export let windowScroll = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let box;
  let pull = 0;
  let start = null;
  let pulling = false;
  let announcement = '';
  let wasRefreshing = refreshing;

  // The finger moves further than the content does: the pull eases towards
  // `max` and never passes it.
  function ease(distance) {
    if (distance <= 0) return 0;
    return max * (1 - Math.exp(-distance / max));
  }

  $: ready = pull >= threshold;
  $: if (refreshing && !pulling) pull = threshold;
  $: if (refreshing !== wasRefreshing) {
    announcement = refreshing ? refreshingLabel : doneLabel;
    if (!refreshing) pull = 0;
    wasRefreshing = refreshing;
  }

  export async function refresh() {
    if (refreshing) return;
    refreshing = true;
    dispatch('refresh');
    if (typeof onRefresh === 'function') {
      try {
        await onRefresh();
      } finally {
        refreshing = false;
      }
    }
  }

  function scrollTop() {
    return windowScroll ? (typeof window !== 'undefined' ? window.scrollY || 0 : 0) : box?.scrollTop || 0;
  }

  function onTouchStart(event) {
    if (disabled || refreshing || event.touches.length !== 1 || scrollTop() > 0) return;
    start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    pulling = false;
  }

  function onTouchMove(event) {
    if (!start) return;
    const dx = event.touches[0].clientX - start.x;
    const dy = event.touches[0].clientY - start.y;
    if (!pulling) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      // Up or sideways is the page's own scroll; only a downward pull is ours.
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || scrollTop() > 0) {
        start = null;
        return;
      }
      pulling = true;
    }
    // The browser would scroll or bounce under the finger; the pull takes it.
    if (event.cancelable) event.preventDefault();
    pull = ease(dy);
  }

  function onTouchEnd() {
    if (!start) return;
    start = null;
    if (!pulling) return;
    pulling = false;
    if (pull >= threshold) void refresh();
    else pull = 0;
  }

  // The move listener has to be able to cancel the scroll, which a passive
  // listener cannot, so it is added by hand. On the window it has to be,
  // because the page below the pull is the scroller there.
  let moveTarget = null;
  onMount(() => {
    moveTarget = windowScroll ? window : box;
    moveTarget?.addEventListener('touchmove', onTouchMove, { passive: false });
    if (windowScroll && typeof document !== 'undefined') {
      windowLocks += 1;
      document.documentElement.classList.add('ui-pull-window');
    }
  });
  onDestroy(() => {
    moveTarget?.removeEventListener('touchmove', onTouchMove);
    if (windowScroll && typeof document !== 'undefined') {
      windowLocks = Math.max(0, windowLocks - 1);
      if (!windowLocks) document.documentElement.classList.remove('ui-pull-window');
    }
  });
</script>

<div
  class="relative {className}"
  role={windowScroll && label ? 'region' : undefined}
  aria-label={windowScroll ? label || undefined : undefined}
  aria-busy={windowScroll ? (refreshing ? 'true' : undefined) : undefined}
  on:touchstart|passive={onTouchStart}
  on:touchend={onTouchEnd}
  on:touchcancel={onTouchEnd}
>
  <div
    class="pointer-events-none absolute inset-x-0 top-0 z-[1] flex flex-col items-center justify-end overflow-hidden text-ink-soft"
    style="height: {pull}px"
    aria-hidden="true"
  >
    <div class="flex h-12 flex-col items-center justify-center gap-1">
      {#if refreshing}
        <Spinner size="sm" />
      {:else if pull > 0}
        <svg
          class="ui-pull-arrow h-4 w-4 {ready ? 'rotate-180' : ''}"
          viewBox="0 0 24 24"
          fill="none"
          style="opacity: {Math.min(1, pull / threshold)}"
        >
          <path
            d="M12 5v14m0 0-5-5m5 5 5-5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="text-whisper">{ready ? releaseLabel : pullLabel}</span>
      {/if}
    </div>
  </div>
  {#if windowScroll}
    <div class={pulling ? '' : 'ui-pull-settle'} style={pull ? `transform: translateY(${pull}px)` : undefined}>
      <slot />
    </div>
  {:else}
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      bind:this={box}
      role={label ? 'region' : undefined}
      aria-label={label || undefined}
      aria-busy={refreshing ? 'true' : undefined}
      tabindex={label ? 0 : undefined}
      class="ui-pull-box overflow-y-auto outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
      style={height ? `height: ${height};` : ''}
    >
      <!-- A moved box still counts toward its scroller's overflow, so the pull alone
           gave a list that just fits a scrollbar, which took width and shifted its
           rows. The clip keeps the scroll height what the content needs. -->
      <div class="ui-pull-clip">
        <div class={pulling ? '' : 'ui-pull-settle'} style={pull ? `transform: translateY(${pull}px)` : undefined}>
          <slot />
        </div>
      </div>
    </div>
  {/if}
  <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
</div>

<style>
  :global(html.ui-pull-window) {
    overscroll-behavior-y: contain;
  }
  .ui-pull-box {
    overscroll-behavior-y: contain;
  }
  .ui-pull-clip {
    overflow: hidden;
    overflow: clip;
  }
  /* The content returns on the kit's curve; reduced motion makes it a jump. */
  .ui-pull-settle,
  .ui-pull-arrow {
    transition: transform var(--ui-duration-base) var(--ui-ease-out);
  }
</style>

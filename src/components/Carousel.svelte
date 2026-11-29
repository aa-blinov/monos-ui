<script>
  /**
   * A row of slides that scrolls sideways. The track is plain CSS scroll snap,
   * so a trackpad, a finger and a scrollbar all work without script; the
   * buttons, the dots and the keys only ask the track to scroll.
   *
   * Slides come from `items` and are drawn by the default slot with `let:item`
   * and `let:index`. Each slide is a group with
   * `aria-roledescription="slide"` and a name from `slideLabel(n, total)`;
   * the whole is a region with `aria-roledescription="carousel"` and `label`.
   * `slideClass` sets a slide's width (one per view by default).
   *
   * Keys: with the track focused, Left/Right move one slide and Home/End jump.
   * `loop` lets previous and next wrap around. There is no autoplay unless
   * `autoplay` is a number of milliseconds; then the carousel rotates, stops
   * while it is hovered or holds focus, never runs when the user prefers
   * reduced motion, and shows a pause button, so stopping it never depends on
   * a mouse. `current` is the bindable index; every move dispatches `change`.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import IconButton from './IconButton.svelte';
  import { isRtl, logicalKey } from '../floating.js';

  export let items = [];
  export let current = 0;
  export let label = '';
  export let loop = false;
  export let autoplay = 0;
  export let dots = true;
  export let slideClass = 'w-full';
  export let gap = 'gap-3';
  export let previousLabel = 'Previous slide';
  export let nextLabel = 'Next slide';
  export let pauseLabel = 'Pause rotation';
  export let playLabel = 'Start rotation';
  export let slideLabel = (n, total) => `${n} of ${total}`;
  export let dotLabel = (n) => `Go to slide ${n}`;
  export let roleDescription = 'carousel';
  export let slideRoleDescription = 'slide';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let track;
  let hovered = false;
  let focused = false;
  let stopped = false;
  let reducedMotion = false;
  let timer = null;
  let scrollFrame = null;
  let settling = null;
  let settleTimer = null;

  $: count = items.length;
  // With several slides in view the last ones can never reach the left edge;
  // the last position is the first slide at which the track is scrolled to
  // its end. Buttons, dots, keys and autoplay all stop there.
  let lastIndex = null;
  let resizer;
  $: last = Math.max(0, Math.min(count - 1, lastIndex ?? count - 1));
  function measureLast() {
    // Before layout (or without one, as in a test runner) every slide counts.
    if (!track || !count || !track.scrollWidth) return;
    const max = track.scrollWidth - track.clientWidth;
    const slides = Array.from(track.querySelectorAll('[data-carousel-slide]'));
    // Distance from the starting edge: in right-to-left text slides start at
    // the right and their offsetLeft falls as the index rises.
    const rtl = isRtl(track);
    const fromStart = (slide) =>
      rtl
        ? track.offsetLeft + track.clientWidth - (slide.offsetLeft + slide.offsetWidth)
        : slide.offsetLeft - track.offsetLeft;
    const at = slides.findIndex((slide) => fromStart(slide) >= max - 1);
    lastIndex = at < 0 ? count - 1 : at;
  }
  // `current` is bindable both ways: a host that sets it scrolls the track, and
  // a list that shrinks never leaves it pointing past the end.
  let applied = current;
  $: if (count && current > last) current = last;
  $: if (track && current !== applied) {
    applied = current;
    goTo(current, { wrap: false });
  }
  $: atStart = current <= 0;
  $: atEnd = current >= last;
  $: rotating = autoplay > 0 && !stopped && !reducedMotion && last > 0;
  $: running = rotating && !hovered && !focused;
  $: schedule(running, autoplay);

  function slideAt(index) {
    return track?.querySelectorAll('[data-carousel-slide]')[index];
  }

  // The scroll position that brings a slide to the starting edge. In right-to-left
  // text the track scrolls from 0 towards negative numbers and slides line up
  // with its right edge.
  function scrollFor(slide) {
    if (isRtl(track)) {
      const offset = slide.offsetLeft + slide.offsetWidth - (track.offsetLeft + track.clientWidth);
      return Math.max(offset, -(track.scrollWidth - track.clientWidth));
    }
    return Math.min(slide.offsetLeft - track.offsetLeft, track.scrollWidth - track.clientWidth);
  }

  function goTo(index, { wrap = loop } = {}) {
    if (!count) return;
    let next = index;
    if (wrap) next = ((index % (last + 1)) + last + 1) % (last + 1);
    else next = Math.max(0, Math.min(last, index));
    const slide = slideAt(next);
    if (track && slide) {
      const left = scrollFor(slide);
      // Only a scroll that will really move waits for its destination; one that
      // stays put would otherwise leave the next swipe ignored.
      if (Math.abs(left - track.scrollLeft) > 1) {
        settling = next;
        clearTimeout(settleTimer);
        // `scrollend` says when a smooth scroll lands; the timer covers browsers without it.
        settleTimer = setTimeout(settle, 1500);
      }
      const behavior = reducedMotion ? 'auto' : 'smooth';
      if (typeof track.scrollTo === 'function') track.scrollTo({ left, behavior });
      else track.scrollLeft = left;
    }
    applied = next;
    if (next !== current) {
      current = next;
      dispatch('change', current);
    }
  }

  // A smooth scroll that landed, or one a swipe interrupted: the slide in view
  // is read again so `current` never sticks on a target that was not reached.
  function settle() {
    settling = null;
    clearTimeout(settleTimer);
    onScroll();
  }

  // The nearest slide to the starting edge is the current one, whatever its width.
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = null;
      if (!track) return;
      const slides = Array.from(track.querySelectorAll('[data-carousel-slide]'));
      let best = current;
      let distance = Infinity;
      slides.forEach((slide, index) => {
        const gapToEdge = Math.abs(scrollFor(slide) - track.scrollLeft);
        if (gapToEdge < distance) {
          distance = gapToEdge;
          best = index;
        }
      });
      // At the end of the track the last position is current, even if an earlier
      // slide is nearer the left edge.
      if (Math.abs(track.scrollLeft) >= track.scrollWidth - track.clientWidth - 1) best = last;
      // A smooth scroll passes the slides it skips; only its destination counts.
      if (settling !== null) {
        if (best === settling) settling = null;
        return;
      }
      if (best !== current) {
        applied = best;
        current = best;
        dispatch('change', current);
      }
    });
  }

  function onKeydown(event) {
    if (event.target !== track) return;
    const key = logicalKey(event);
    if (key === 'ArrowRight') goTo(current + 1);
    else if (key === 'ArrowLeft') goTo(current - 1);
    else if (key === 'Home') goTo(0, { wrap: false });
    else if (key === 'End') goTo(last, { wrap: false });
    else return;
    event.preventDefault();
  }

  function schedule(active, delay) {
    clearInterval(timer);
    timer = null;
    if (active && delay > 0) timer = setInterval(() => goTo(current + 1, { wrap: true }), delay);
  }

  function onFocusOut(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) focused = false;
  }

  let motionQuery;
  const onMotion = (event) => (reducedMotion = event.matches);

  onMount(() => {
    if (typeof window.matchMedia !== 'function') return;
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = motionQuery.matches;
    motionQuery.addEventListener?.('change', onMotion);
  });

  onMount(() => {
    measureLast();
    const slide = slideAt(current);
    if (current > 0 && track && slide) track.scrollLeft = scrollFor(slide);
    if (typeof ResizeObserver !== 'undefined') {
      resizer = new ResizeObserver(measureLast);
      resizer.observe(track);
    }
  });
  $: (items, track && Promise.resolve().then(measureLast));

  onDestroy(() => {
    clearInterval(timer);
    clearTimeout(settleTimer);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    motionQuery?.removeEventListener?.('change', onMotion);
    resizer?.disconnect();
  });
</script>

<section
  aria-roledescription={roleDescription}
  aria-label={label || undefined}
  class="relative flex flex-col {className}"
  on:mouseenter={() => (hovered = true)}
  on:mouseleave={() => (hovered = false)}
  on:focusin={() => (focused = true)}
  on:focusout={onFocusOut}
>
  <!-- The controls come first in the tab order, as the carousel pattern asks (a
       person reaches pause before the moving slides); `order-last` draws them below. -->
  {#if last > 0}
    <div class="order-last mt-3 flex items-center justify-between gap-3">
      <div class="flex items-center gap-1">
        {#if autoplay > 0 && !reducedMotion}
          <IconButton
            label={stopped ? playLabel : pauseLabel}
            variant="ghost"
            size="sm"
            class="touch:h-11 touch:w-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
            on:click={() => (stopped = !stopped)}
          >
            {#if stopped}
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M8 5v14l11-7L8 5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
              </svg>
            {:else}
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 5v14M15 5v14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
            {/if}
          </IconButton>
        {/if}
        {#if dots}
          <div class="flex flex-wrap items-center">
            {#each items.slice(0, last + 1) as _, index}
              <button
                type="button"
                aria-label={dotLabel(index + 1)}
                aria-current={index === current ? 'true' : undefined}
                class="group inline-flex h-6 w-6 items-center justify-center rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] max-sm:h-11 touch:h-11 max-sm:w-7 touch:w-7"
                on:click={() => goTo(index, { wrap: false })}
              >
                <span
                  class="block h-1.5 rounded-full transition-all duration-base {index === current
                    ? 'w-4 bg-ink forced-colors:bg-[Highlight]'
                    : 'w-1.5 bg-line-strong group-hover:bg-ink-faint forced-colors:bg-[CanvasText]'}"
                ></span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <IconButton
          label={previousLabel}
          size="sm"
          class="touch:h-11 touch:w-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
          aria-disabled={!loop && atStart ? 'true' : undefined}
          on:click={() => {
            if (loop || !atStart) goTo(current - 1);
          }}
        >
          <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m15 6-6 6 6 6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </IconButton>
        <IconButton
          label={nextLabel}
          size="sm"
          class="touch:h-11 touch:w-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
          aria-disabled={!loop && atEnd ? 'true' : undefined}
          on:click={() => {
            if (loop || !atEnd) goTo(current + 1);
          }}
        >
          <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </IconButton>
      </div>
    </div>
  {/if}
  <!-- The track only scrolls, its DOM never changes, so the slide in view is announced here instead. -->
  <p class="sr-only" aria-live={running ? 'off' : 'polite'} aria-atomic="true">
    {count ? slideLabel(current + 1, count) : ''}
  </p>
  <!-- A focusable scroll region is how keyboard users reach the arrow keys. -->
  <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
  <div
    bind:this={track}
    tabindex="0"
    role="group"
    class="ui-carousel-track flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {gap}"
    on:scroll={onScroll}
    on:scrollend={settle}
    on:keydown={onKeydown}
  >
    {#each items as item, index}
      <div
        data-carousel-slide
        role="group"
        aria-roledescription={slideRoleDescription}
        aria-label={slideLabel(index + 1, count)}
        class="min-w-0 shrink-0 snap-start {slideClass}"
      >
        <slot {item} {index} />
      </div>
    {/each}
  </div>
</section>

<style>
  .ui-carousel-track {
    scrollbar-width: none;
  }
  .ui-carousel-track::-webkit-scrollbar {
    display: none;
  }
</style>

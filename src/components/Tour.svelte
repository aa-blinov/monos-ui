<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A guided walk through a screen, one step at a time. `steps` is
   * `{ target, title, body?, placement? }[]`; `target` is an element or a CSS
   * selector, and a step whose target is missing is shown in the middle of the
   * window. The page is dimmed with a cut-out around the target, and a card next
   * to it, placed with the kit's floating rules and mirrored in right-to-left
   * text, says `stepLabel(n, total)` with Back, Next and Skip, or Done on the
   * last step.
   *
   * placement: bottom | top | left | right
   *
   * `open` and `step` (from 0) are bindable. Every move dispatches `change`
   * (`{ step }`); Done dispatches `finish`; Skip and Escape dispatch `skip`
   * (`{ step }`). Each step's card takes focus, so a screen reader reads its
   * title and text, and Tab stays inside it; closing gives focus back to what
   * had it. The target is scrolled into view, and the cut-out follows scrolling,
   * resizing and the target's own size. With reduced motion the scroll jumps and
   * nothing slides.
   *
   * The page cannot be clicked during a tour; Escape or Skip always ends it.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { TABBABLE, isRtl, placeNextTo, portal, viewportWidth } from '../floating.js';
  import { fade, pop, reducedMotion } from '../motion.js';
  import { closeOverlay, isTopModal, isTopOverlay, openOverlay } from '../overlay-stack.js';
  import Button from './Button.svelte';

  export let steps = [];
  export let open = false;
  export let step = 0;
  export let label = 'Tour';
  export let backLabel = 'Back';
  export let nextLabel = 'Next';
  export let skipLabel = 'Skip';
  export let doneLabel = 'Done';
  export let stepLabel = (n, total) => `Step ${n} of ${total}`;
  export let padding = 6;
  export let closeOnEscape = true;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const titleId = `ui-tour-title-${uid}`;
  const bodyId = `ui-tour-body-${uid}`;
  const token = {};

  let card;
  let hole = null;
  let place = { left: 0, top: 0, ready: false };
  let lastFocused = null;
  let wasOpen = false;
  let frame = 0;
  let observer = null;
  let watched = null;

  $: total = steps.length;
  $: index = Math.min(Math.max(0, Math.floor(Number(step) || 0)), Math.max(0, total - 1));
  $: current = steps[index];
  $: last = index === total - 1;

  function resolve(target) {
    if (!target || typeof document === 'undefined') return null;
    if (typeof target === 'string') return document.querySelector(target);
    return target instanceof Element ? target : null;
  }

  function inView(element) {
    const box = element.getBoundingClientRect();
    return box.top >= 0 && box.left >= 0 && box.bottom <= window.innerHeight && box.right <= viewportWidth();
  }

  function measure() {
    frame = 0;
    if (!open || !current) return;
    const element = resolve(current.target);
    if (element) {
      const box = element.getBoundingClientRect();
      hole = {
        left: box.left - padding,
        top: box.top - padding,
        right: box.right + padding,
        bottom: box.bottom + padding,
        width: box.width + padding * 2,
        height: box.height + padding * 2,
      };
    } else {
      hole = null;
    }
    position();
  }

  function position() {
    if (!card || typeof window === 'undefined') return;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    if (!hole) {
      place = {
        left: Math.max(8, (viewportWidth() - width) / 2),
        top: Math.max(8, (window.innerHeight - height) / 2),
        ready: true,
      };
      return;
    }
    const spot = placeNextTo(hole, width, height, {
      side: current.placement || 'bottom',
      align: 'start',
      gap: 10,
      rtl: isRtl(card),
    });
    place = { left: spot.left, top: spot.top, ready: true };
  }

  // Scroll, resize and the target's own changes arrive many times a frame; one
  // measurement per frame keeps up with them.
  function schedule() {
    if (frame || typeof window === 'undefined') return;
    frame = window.requestAnimationFrame ? window.requestAnimationFrame(measure) : (measure(), 0);
  }

  function watch(element) {
    if (watched === element) return;
    observer?.disconnect();
    watched = element;
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(schedule);
    if (element) observer.observe(element);
    if (card) observer.observe(card);
  }

  async function showStep() {
    if (!open || !current) return;
    place = { ...place, ready: false };
    const element = resolve(current.target);
    if (element && !inView(element)) {
      element.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
    await tick();
    watched = null;
    watch(element);
    measure();
  }

  // Each step's card is a new element. It takes focus as it mounts, so a screen
  // reader reads the new title and text; the button that moved on went away
  // with the old card and would otherwise leave focus on the page.
  function mountCard(node) {
    card = node;
    watched = null;
    watch(resolve(current?.target));
    measure();
    // A card is hidden until it is placed, and a hidden element cannot take
    // focus; the placement lands with the next update.
    void tick().then(() => {
      if (node.isConnected && open) node.focus({ preventScroll: true });
    });
    return {
      destroy() {
        if (card === node) card = null;
      },
    };
  }

  $: if (open && current) void showStep(index, current);

  function activate() {
    lastFocused = typeof document !== 'undefined' ? document.activeElement : null;
    openOverlay(token, { modal: true });
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule, { passive: true });
  }

  function deactivate() {
    closeOverlay(token);
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame?.(frame);
    }
    frame = 0;
    observer?.disconnect();
    observer = null;
    watched = null;
    hole = null;
    if (lastFocused && typeof lastFocused.focus === 'function' && lastFocused.isConnected) lastFocused.focus();
    lastFocused = null;
  }

  $: if (open && !wasOpen) {
    wasOpen = true;
    activate();
  }
  $: if (!open && wasOpen) {
    wasOpen = false;
    deactivate();
  }

  onDestroy(() => {
    if (!wasOpen) return;
    wasOpen = false;
    deactivate();
  });

  function go(next) {
    step = next;
    dispatch('change', { step: next });
  }

  function next() {
    if (last) {
      open = false;
      dispatch('finish');
    } else go(index + 1);
  }

  function back() {
    if (index > 0) go(index - 1);
  }

  function skip() {
    const at = index;
    open = false;
    dispatch('skip', { step: at });
  }

  function onKeydown(event) {
    if (!open) return;
    if (event.key === 'Escape' && closeOnEscape) {
      if (!isTopOverlay(token) || event.defaultPrevented) return;
      event.preventDefault();
      skip();
      return;
    }
    if (event.key !== 'Tab' || !isTopModal(token) || !card) return;
    const all = [...card.querySelectorAll(TABBABLE)];
    if (!all.length) return;
    const first = all[0];
    const end = all[all.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === card)) {
      event.preventDefault();
      end.focus();
    } else if (!event.shiftKey && (document.activeElement === end || !card.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if open && current}
  <div use:portal class="fixed inset-0 z-modal {className}">
    <!-- The dimmed page takes every click, so a tour cannot be lost behind a stray one. -->
    <div class="absolute inset-0" in:fade out:fade aria-hidden="true">
      {#if hole}
        <div
          class="pointer-events-none absolute rounded-ui transition-[left,top,width,height] duration-base ease-ui-out"
          style="left: {hole.left}px; top: {hole.top}px; width: {hole.width}px; height: {hole.height}px; box-shadow: 0 0 0 200vmax var(--ui-scrim)"
        ></div>
      {:else}
        <div class="absolute inset-0 bg-scrim"></div>
      {/if}
    </div>
    {#key index}
      <div
        use:mountCard
        in:pop={{ side: 'bottom' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={current.title ? titleId : undefined}
        aria-label={current.title ? undefined : label}
        aria-describedby={current.body ? bodyId : undefined}
        tabindex="-1"
        class="absolute w-[min(20rem,calc(100vw-1rem))] rounded-ui border border-line bg-canvas p-4 text-ink shadow-overlay outline-none"
        style="left: {place.left}px; top: {place.top}px; visibility: {place.ready ? 'visible' : 'hidden'}"
      >
        <p class="text-xs tabular-nums text-ink-faint">{stepLabel(index + 1, total)}</p>
        {#if current.title}
          <h2 id={titleId} class="mt-1 text-sm font-bold">{current.title}</h2>
        {/if}
        {#if current.body}
          <p id={bodyId} class="mt-1.5 text-sm leading-relaxed text-ink-soft">{current.body}</p>
        {/if}
        <div class="mt-4 flex flex-wrap items-center gap-2">
          {#if !last}
            <Button variant="text" size="sm" on:click={skip}>{skipLabel}</Button>
          {/if}
          <span class="flex-1"></span>
          {#if index > 0}
            <Button variant="secondary" size="sm" on:click={back}>{backLabel}</Button>
          {/if}
          <Button size="sm" on:click={next}>{last ? doneLabel : nextLabel}</Button>
        </div>
      </div>
    {/key}
  </div>
{/if}

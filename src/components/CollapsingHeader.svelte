<script>
  /**
   * The top of a phone screen with a large title that gives way to a compact
   * bar as the content scrolls, as a settings or mail screen does. The bar
   * sticks to the top with the safe-area insets; its small title fades in only
   * once the large one has scrolled under it, so the name is never shown twice.
   *
   * The large title is the page's one heading (`h1`); the small one repeats it
   * for the eye and is hidden from assistive tech. `scrollTarget` is the
   * element that scrolls, for a header inside a scrolling box; without it the
   * page's scroll is read. `collapsed` is bound out for a host that wants to
   * follow it.
   *
   * `back` shows a back button that dispatches `back`; the `leading` slot
   * replaces it, `actions` sits at the end of the bar, and the `below` slot
   * sits under the large title (a search field) and scrolls away with it.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import IconButton from './IconButton.svelte';

  export let title = '';
  export let subtitle = '';
  export let back = false;
  export let backLabel = 'Back';
  export let scrollTarget = null;
  export let collapsed = false;
  export let bordered = true;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let bar;
  let heading;
  let frame = 0;
  let listening = null;

  function measure() {
    frame = 0;
    if (!bar || !heading) return;
    const title = heading.getBoundingClientRect();
    // Nothing laid out (hidden, or a test DOM): nothing has scrolled away.
    if (!title.height) {
      collapsed = false;
      return;
    }
    // Collapsed once the large title's bottom has passed under the bar.
    collapsed = title.bottom <= bar.getBoundingClientRect().bottom;
  }

  function onScroll() {
    if (frame) return;
    frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(measure) : (measure(), 0);
  }

  function listen(target) {
    if (typeof window === 'undefined') return;
    const next = target || window;
    if (listening === next) return;
    listening?.removeEventListener('scroll', onScroll);
    listening = next;
    listening.addEventListener('scroll', onScroll, { passive: true });
    measure();
  }

  $: if (bar) listen(scrollTarget);

  onMount(() => {
    window.addEventListener('resize', onScroll, { passive: true });
    measure();
  });
  onDestroy(() => {
    if (typeof window === 'undefined') return;
    listening?.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  });
</script>

<!-- No wrapper: a sticky bar sticks only inside its parent, and the bar has to
     stay up for the whole screen, not just while the large title is in view. -->
<div
  bind:this={bar}
  class="sticky top-0 z-menu bg-canvas text-ink transition-colors duration-base {bordered && collapsed
    ? 'border-b border-line'
    : 'border-b border-transparent'} {className}"
  style="padding-top: var(--ui-safe-top); padding-inline-start: var(--ui-safe-left); padding-inline-end: var(--ui-safe-right);"
  data-collapsed={collapsed ? 'true' : undefined}
>
  <div class="grid h-bar grid-cols-[minmax(2.75rem,1fr)_auto_minmax(2.75rem,1fr)] items-center gap-2 px-2">
    <div class="flex min-w-0 items-center justify-start">
      {#if $$slots.leading}
        <slot name="leading" />
      {:else if back}
        <IconButton
          label={backLabel}
          variant="ghost"
          size="lg"
          tooltipText=""
          class="-ms-1"
          on:click={() => dispatch('back')}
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
      {/if}
    </div>
    <p
      class="ui-collapsing-title min-w-0 max-w-[55vw] truncate text-center text-sm font-bold tracking-tight {collapsed
        ? 'opacity-100'
        : 'opacity-0'}"
      dir="auto"
      aria-hidden="true"
    >
      {title}
    </p>
    <div class="flex min-w-0 items-center justify-end gap-1">
      <slot name="actions" />
    </div>
  </div>
</div>
<div
  class="px-4 pb-3 pt-1"
  style="padding-inline-start: max(1rem, var(--ui-safe-left)); padding-inline-end: max(1rem, var(--ui-safe-right));"
>
  <h1 bind:this={heading} class="text-2xl font-bold tracking-tight text-ink">
    <slot>{title}</slot>
  </h1>
  {#if subtitle}
    <p class="mt-1 text-xs text-ink-soft">{subtitle}</p>
  {/if}
  {#if $$slots.below}
    <div class="mt-3">
      <slot name="below" />
    </div>
  {/if}
</div>

<style>
  /* The small title fades on the kit's timing; reduced motion makes it a cut. */
  .ui-collapsing-title {
    transition: opacity var(--ui-duration-fast) var(--ui-ease-out);
  }
</style>

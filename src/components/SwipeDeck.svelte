<script>
  /**
   * A deck of cards, one on top of the other. The front card can be pulled
   * sideways: past `threshold` px it flies off and `action` fires with
   * `{ direction, item, index }`; short of it, it springs back. The card
   * behind rises and grows with the pull — `lift` goes 0 to 1 as the pull
   * crosses the threshold, and is also set as the `--lift` custom property
   * on the root so the card behind can fade its own content in.
   *
   * The cards are the host's, through the `card` slot, which receives
   * `item`, `index`, `offset` (the pull in px, front card only), `lift`,
   * `front` and `flying`. A card that stamps a word on itself while it is
   * pulled reads those two and stamps. Only the first two items render.
   *
   * `act(direction)` flies the front card off the same way a pull past the
   * threshold does, for the buttons under the deck. After `action` the host
   * removes the item; if it does not, the card comes back.
   *
   * A pull counts as sideways only from 14 px and only when it is clearly
   * horizontal, and the front card takes `touch-action: pan-y`, so vertical
   * scrolling inside the card stays the browser's. Touch only: a mouse
   * already has the buttons.
   */
  import { createEventDispatcher, onDestroy } from 'svelte';

  export let items = [];
  export let threshold = 92;
  export let flyMs = 220;
  export let label = '';
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  const START = 14;

  let root;
  let offset = 0;
  let swiping = false;
  let flying = false;
  let startX = 0;
  let startY = 0;
  let flyTimer = null;
  let frontItem = null;

  $: lift = Math.min(1, Math.abs(offset) / threshold);
  $: tilt = Math.max(-14, Math.min(14, offset / 18));
  $: shown = items.slice(0, 2);

  // A new front card starts centred: the last pull belonged to the gone one.
  $: if (shown[0] && shown[0] !== frontItem) {
    frontItem = shown[0];
    if (!flying) offset = 0;
  }

  export function act(direction) {
    if (flying || disabled || (direction !== 'left' && direction !== 'right')) return;
    if (!shown.length) return;
    flying = true;
    swiping = false;
    const fly = root ? root.clientWidth * 1.5 + 120 : 600;
    offset = direction === 'right' ? fly : -fly;
    flyTimer = setTimeout(() => {
      flyTimer = null;
      dispatch('action', { direction, item: shown[0], index: 0 });
      flying = false;
      offset = 0;
    }, flyMs);
  }

  function onTouchStart(event) {
    if (disabled || flying || event.touches.length !== 1) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    offset = 0;
    swiping = false;
  }

  function onTouchMove(event) {
    if (disabled || flying || event.touches.length !== 1) return;
    const dx = event.touches[0].clientX - startX;
    const dy = event.touches[0].clientY - startY;
    if (!swiping) {
      if (Math.abs(dx) < START) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5) return;
      swiping = true;
    }
    offset = dx;
  }

  function onTouchEnd() {
    if (flying) return;
    if (!swiping) {
      offset = 0;
      return;
    }
    swiping = false;
    if (offset >= threshold) act('right');
    else if (offset <= -threshold) act('left');
    else offset = 0;
  }

  onDestroy(() => {
    if (flyTimer) clearTimeout(flyTimer);
  });
</script>

<div
  bind:this={root}
  role={label ? 'region' : undefined}
  aria-label={label || undefined}
  data-dragging={swiping ? 'true' : undefined}
  class="ui-swipe-deck relative {className}"
  style="--lift: {lift}"
>
  {#each shown as item, i (item)}
    {#if i === 1}
      <div
        class="ui-deck-card ui-deck-behind absolute inset-0"
        aria-hidden="true"
        inert={true}
        style="transform: scale({0.94 + 0.06 * lift})"
      >
        <slot name="card" {item} index={i} offset={0} {lift} front={false} {flying}></slot>
      </div>
    {:else}
      <!-- A pull is an enhancement: the card stays fully usable without it, and act() beside the deck does the same. -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div
        class="ui-deck-card ui-deck-front absolute inset-x-0 top-0 bottom-3 z-[1] touch-pan-y"
        style="transform: translateX({offset}px) rotate({tilt}deg){flying
          ? `; transition: transform ${flyMs}ms cubic-bezier(0.2, 0.7, 0.3, 1)`
          : ''}"
        on:touchstart|passive={onTouchStart}
        on:touchmove|passive={onTouchMove}
        on:touchend={onTouchEnd}
        on:touchcancel={onTouchEnd}
      >
        <slot name="card" {item} index={i} {offset} {lift} front={true} {flying}></slot>
      </div>
    {/if}
  {/each}
</div>

<style>
  .ui-deck-card {
    transition: transform var(--ui-duration-base) cubic-bezier(0.2, 0.7, 0.3, 1);
    transform-origin: 50% 100%;
  }
  .ui-swipe-deck[data-dragging] .ui-deck-card {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .ui-deck-card {
      transition: none;
    }
  }
</style>

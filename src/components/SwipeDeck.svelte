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
  export let flyMs = 950;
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
      const item = shown[0];
      flying = false;
      offset = 0;
      dispatch('action', { direction, item, index: 0 });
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
    {@const isFront = i === 0}
    <!-- A pull is an enhancement: the card stays fully usable without it, and act() beside the deck does the same. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class="ui-deck-card absolute inset-x-0 top-0 bottom-3 {isFront
        ? 'ui-deck-front z-[1] touch-pan-y'
        : 'ui-deck-behind pointer-events-none'}"
      aria-hidden={isFront ? undefined : 'true'}
      inert={isFront ? undefined : true}
      style={isFront
        ? `transform: translate3d(${offset}px, 0, 0) rotate(${tilt}deg); opacity: ${flying ? 0 : 1}${
            flying
              ? `; transition: transform ${flyMs}ms cubic-bezier(0.25, 0.8, 0.25, 1), opacity ${flyMs}ms ease-out`
              : ''
          }`
        : `transform: scale(${0.94 + 0.06 * lift})`}
      on:touchstart|passive={isFront ? onTouchStart : undefined}
      on:touchmove|passive={isFront ? onTouchMove : undefined}
      on:touchend={isFront ? onTouchEnd : undefined}
      on:touchcancel={isFront ? onTouchEnd : undefined}
    >
      <slot name="card" {item} index={i} offset={isFront ? offset : 0} {lift} front={isFront} {flying}></slot>
    </div>
  {/each}
</div>

<style>
  .ui-deck-card {
    transition:
      transform 750ms cubic-bezier(0.25, 0.8, 0.25, 1),
      opacity 650ms ease-out;
    transform-origin: 50% 100%;
    will-change: transform, opacity;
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

<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A rich preview that appears while the pointer rests on its trigger: a
   * note's first lines behind a link, a person behind a name. It opens after the
   * kit's hover delay, immediately on keyboard focus, and stays open while the
   * pointer moves into it, so its links can be clicked.
   *
   * A finger cannot hover, so on a touch screen the trigger keeps its own job
   * (following the link) and the card is not shown. On keyboard focus the card
   * opens and its text describes the trigger to a screen reader, but Tab does
   * not enter it: links inside are a pointer convenience. Anything vital
   * belongs on the page the trigger leads to, not only in the card.
   *
   *   <HoverCard>
   *     <a slot="trigger" href="/notes/roadmap">Roadmap</a>
   *     …preview…
   *   </HoverCard>
   */
  import { onDestroy, tick } from 'svelte';
  import { TABBABLE, isRtl, placeNextTo, portal } from '../floating.js';
  import { animateElement } from '../motion.js';
  import { HOVER_DELAY } from '../tooltip.js';

  export let placement = 'bottom';
  export let align = 'start';
  export let openDelay = HOVER_DELAY;
  export let closeDelay = 150;
  export let width = 'md';

  let className = '';
  export { className as class };

  const cardId = `ui-hovercard-${++counter}`;
  const widths = { sm: 'w-56', md: 'w-72', lg: 'w-96' };
  let open = false;
  let anchor;
  let card;
  let position = { left: -9999, top: -9999 };
  let openTimer = null;
  let closeTimer = null;

  async function show() {
    clearTimeout(closeTimer);
    if (open) return;
    open = true;
    await tick();
    const target = anchor?.firstElementChild || anchor;
    if (!target || !card) return;
    const rect = target.getBoundingClientRect();
    const place = placeNextTo(rect, card.offsetWidth, card.offsetHeight, {
      side: placement,
      align,
      gap: 8,
      rtl: isRtl(target),
    });
    position = { left: place.left, top: place.top };
    animateElement(card, { side: place.side === 'top' ? 'top' : 'bottom' });
  }

  function hide() {
    clearTimeout(openTimer);
    open = false;
    position = { left: -9999, top: -9999 };
  }

  function scheduleOpen(event) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    clearTimeout(closeTimer);
    clearTimeout(openTimer);
    openTimer = setTimeout(show, openDelay);
  }

  function scheduleClose() {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(hide, closeDelay);
  }

  function onFocusIn(event) {
    // Only a keyboard focus opens at once; a click also focuses and should not.
    if (event.target.matches?.(':focus-visible')) void show();
  }

  // The card is always in the page (hidden while closed) and the focusable
  // trigger is described by it from the start: a description added after focus
  // lands is not read by NVDA or JAWS. A hidden element still describes.
  $: trigger = anchor?.querySelector('a[href], button, [tabindex]:not([tabindex="-1"])') || null;
  $: if (trigger) trigger.setAttribute('aria-describedby', cardId);

  function onKeydown(event) {
    if (event.key === 'Escape' && open) {
      // The card closes alone; a dialog it sits in stays open. The listener
      // runs in the capture phase, before the dialog's, and marks the key taken.
      event.preventDefault();
      hide();
    }
  }

  function pointerOnly(node) {
    const original = new Map();
    const sync = () => {
      for (const element of node.querySelectorAll(TABBABLE)) {
        if (!original.has(element)) original.set(element, element.getAttribute('tabindex'));
        if (element.getAttribute('tabindex') !== '-1') element.setAttribute('tabindex', '-1');
      }
    };
    sync();
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(sync);
    observer?.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });
    return {
      destroy() {
        observer?.disconnect();
        for (const [element, value] of original) {
          if (value === null) element.removeAttribute('tabindex');
          else element.setAttribute('tabindex', value);
        }
      },
    };
  }

  onDestroy(() => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
  });
</script>

<svelte:window on:scroll|capture={() => open && hide()} on:keydown|capture={onKeydown} />

<!-- svelte-ignore a11y-no-static-element-interactions -->
<span
  bind:this={anchor}
  class="inline-block"
  on:pointerenter={scheduleOpen}
  on:pointerleave={scheduleClose}
  on:focusin={onFocusIn}
  on:focusout={scheduleClose}
>
  <slot name="trigger" />
  <!-- The card sits inside the trigger's box and moves to the body when it
       mounts. Written after the box, the line break before it stayed in the
       text as a space after the trigger; in here it is trailing white space,
       which an inline block drops. -->
  <!-- A span, not a div: a hover card in a paragraph would put a div inside a
       <p>, which the HTML parser closes early, so server-rendered markup
       would not match what hydration expects. Fixed positioning already lays
       it out as a block, and the hidden attribute still hides it. -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <span
    use:portal
    use:pointerOnly
    bind:this={card}
    id={cardId}
    hidden={!open}
    class="fixed z-tooltip max-w-[calc(100vw-1rem)] rounded-ui border border-line bg-canvas p-4 text-ink shadow-overlay {widths[
      width
    ] || widths.md} {className}"
    style="left: {position.left}px; top: {position.top}px"
    on:pointerenter={() => clearTimeout(closeTimer)}
    on:pointerleave={scheduleClose}
  >
    <slot />
  </span>
</span>

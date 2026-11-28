<script>
  /**
   * A menu that opens where the pointer is: a right-click, a long press on a
   * touch screen, or Shift+F10 and the Menu key on a focused element inside.
   * The content to click on is the default slot; the menu leaves the page's
   * overflow and stacking, so a card in a scrolling board can still open it.
   *
   * Items: `{ value, label, icon?, shortcut?, checked?, danger?, disabled?, items?, separator?, heading? }`.
   * An item with `items` opens a submenu to the side, by hover, Enter or ArrowRight.
   *
   * `select` carries the item; `open` carries the element that was clicked, so
   * one menu can serve a whole list.
   */
  import { createEventDispatcher, onDestroy } from 'svelte';
  import { placeAtPoint, portal } from '../floating.js';
  import MenuPanel from './internal/MenuPanel.svelte';

  export let items = [];
  export let label = 'Context menu';
  export let disabled = false;
  export let longPress = 500;
  export let keyLabels = {};

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let open = false;
  let position = { left: 0, top: 0 };
  let host;
  let layer;
  let lastFocused = null;
  let pressTimer = null;
  let pressStart = null;

  function estimate() {
    const rows = items.filter((item) => !item.separator).length;
    const lines = items.filter((item) => item.separator).length;
    return { width: 224, height: rows * 34 + lines * 9 + 10 };
  }

  function show(x, y, target) {
    if (disabled || !items.length) return;
    lastFocused = document.activeElement;
    const { width, height } = estimate();
    position = placeAtPoint(x, y, width, height);
    open = true;
    dispatch('open', { target });
  }

  function close(returnFocus = true) {
    if (!open) return;
    open = false;
    dispatch('close');
    if (returnFocus && lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function onContextMenu(event) {
    if (disabled) return;
    event.preventDefault();
    // Android sends its own contextmenu after a long press; the menu opens once.
    cancelPress();
    if (open) return;
    show(event.clientX, event.clientY, event.target);
  }

  function onKeydown(event) {
    if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
      event.preventDefault();
      const rect = event.target.getBoundingClientRect();
      show(rect.left + 8, rect.bottom, event.target);
    }
  }

  // Touch has no right button; a held finger is the gesture phones use for it.
  function onPointerDown(event) {
    if (event.pointerType !== 'touch' || !longPress) return;
    const { clientX, clientY, target } = event;
    pressStart = { x: clientX, y: clientY };
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => show(clientX, clientY, target), longPress);
  }

  function cancelPress() {
    clearTimeout(pressTimer);
  }

  // A finger never holds perfectly still; only a real drag cancels the press.
  function onPointerMove(event) {
    if (!pressStart) return;
    if (Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 8) cancelPress();
  }

  function onWindowScroll(event) {
    if (open && !layer?.contains(event.target)) close();
  }

  function onWindowPointerDown(event) {
    if (open && layer && !layer.contains(event.target)) close(false);
  }

  function onSelect(event) {
    dispatch('select', event.detail);
    close();
  }

  onDestroy(() => clearTimeout(pressTimer));
</script>

<!-- A menu closed by the window (blur, resize, a scroll) still hands focus back,
     so Alt-Tab or a zoom never leaves focus on the page itself. -->
<svelte:window
  on:pointerdown|capture={onWindowPointerDown}
  on:blur={() => close()}
  on:resize={() => close()}
  on:scroll|capture={onWindowScroll}
/>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  bind:this={host}
  class={className}
  on:contextmenu={onContextMenu}
  on:keydown={onKeydown}
  on:pointerdown={onPointerDown}
  on:pointerup={cancelPress}
  on:pointermove={onPointerMove}
  on:pointercancel={cancelPress}
>
  <slot {open} />
</div>

{#if open}
  <div use:portal bind:this={layer}>
    <MenuPanel
      {items}
      {label}
      {keyLabels}
      left={position.left}
      top={position.top}
      on:select={onSelect}
      on:close={() => close()}
    />
  </div>
{/if}

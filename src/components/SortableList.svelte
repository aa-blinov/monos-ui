<script>
  /**
   * A list a person can put in their own order, by pointer or by keyboard.
   * `items` is bindable and changes only when a drag is dropped; `change`
   * reports `{ items, from, to }` when the order really moved.
   *
   * With `handle` (the default) a grip button at the start of each row is the
   * only thing that drags, so the row's own content stays clickable and, on a
   * phone, a swipe across the rows still scrolls. Without it the whole row is
   * the button and a finger has to rest on it briefly before it lifts.
   *
   * Keyboard, the pattern screen-reader users know from drag-and-drop boards:
   * the grip is one roving tab stop; Up/Down (Left/Right when horizontal) walk
   * between grips; Space or Enter picks a row up, the arrows move it, Home/End
   * send it to an end, Space or Enter drops it and Escape puts it back. Every
   * step is spoken through a polite live region, in words the `announce*`
   * props supply.
   *
   * The `item` slot receives `item`, `index` and `dragging`.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import LiveRegion from './LiveRegion.svelte';
  import { listFlip } from '../motion.js';
  import { clamp, defaultItemLabel, defaultKey, moveItem, pressDrag, slotIndex } from '../sortable.js';
  import { isRtl, logicalKey } from '../floating.js';

  export let items = [];
  export let getKey = defaultKey;
  export let label = '';
  export let orientation = 'vertical';
  export let handle = true;
  export let disabled = false;
  export let grabLabel = 'Drag to reorder';
  export let itemLabel = defaultItemLabel;
  export let announceGrab = (item, position, total) =>
    `${itemLabel(item)}, picked up. Position ${position} of ${total}. Use the arrow keys to move, Space to drop, Escape to cancel.`;
  export let announceMove = (item, position, total) => `${itemLabel(item)}, moved to position ${position} of ${total}.`;
  export let announceDrop = (item, position, total) => `${itemLabel(item)}, dropped. Position ${position} of ${total}.`;
  export let announceCancel = (item, position) =>
    `Reorder cancelled. ${itemLabel(item)} returned to position ${position}.`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let root;
  let listElement;
  let region;
  // The order on screen while something is carried; `items` only changes on a drop.
  let draft = null;
  let carried = undefined;
  let mode = null;
  let from = -1;
  let focusKey = undefined;
  let press = null;

  $: horizontal = orientation === 'horizontal';
  $: list = draft ?? items;
  $: if (list.length && !list.some((item) => getKey(item) === focusKey)) focusKey = getKey(list[0]);

  function say(text) {
    region?.announce(text);
  }

  function indexOf(key) {
    return list.findIndex((item) => getKey(item) === key);
  }

  function controls() {
    return [...(listElement?.querySelectorAll('[data-sortable-control]') || [])];
  }

  async function focusKeyed(key) {
    focusKey = key;
    await tick();
    const index = indexOf(key);
    const control = controls()[index];
    if (control && document.activeElement !== control) control.focus();
  }

  function pickUp(item, index, how) {
    draft = items.slice();
    carried = getKey(item);
    focusKey = carried;
    mode = how;
    from = index;
    say(announceGrab(item, index + 1, draft.length));
  }

  function shift(to) {
    const at = indexOf(carried);
    const next = clamp(to, 0, draft.length - 1);
    const item = draft[at];
    if (next !== at) draft = moveItem(draft, at, next);
    if (mode === 'keyboard') {
      say(announceMove(item, next + 1, draft.length));
      void focusKeyed(carried);
    }
  }

  function finish() {
    draft = null;
    carried = undefined;
    mode = null;
    press = null;
  }

  function drop() {
    if (!draft) return;
    const how = mode;
    const to = indexOf(carried);
    const item = draft[to];
    const total = draft.length;
    const key = carried;
    const start = from;
    items = draft;
    finish();
    say(announceDrop(item, to + 1, total));
    if (to !== start) dispatch('change', { items, from: start, to });
    if (how === 'keyboard') void focusKeyed(key);
  }

  function cancel() {
    if (!draft) return;
    const how = mode;
    const key = carried;
    const item = draft[indexOf(key)];
    const start = from;
    finish();
    say(announceCancel(item, start + 1));
    if (how === 'keyboard') void focusKeyed(key);
  }

  function onKeydown(event, item, index) {
    if (disabled || mode === 'pointer') return;
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const key = logicalKey(event);
    if (mode === 'keyboard') {
      if (key === forward) shift(index + 1);
      else if (key === back) shift(index - 1);
      else if (key === 'Home') shift(0);
      else if (key === 'End') shift(list.length - 1);
      else if (key === ' ' || key === 'Enter') drop();
      else if (key === 'Escape') cancel();
      else if (key !== 'Tab') return;
      if (key !== 'Tab') {
        event.preventDefault();
        // An Escape that puts a row back must not also close the dialog around the list.
        event.stopPropagation();
      }
      return;
    }
    if (key === ' ' || key === 'Enter') pickUp(item, index, 'keyboard');
    else if (key === forward && index < list.length - 1) void focusKeyed(getKey(list[index + 1]));
    else if (key === back && index > 0) void focusKeyed(getKey(list[index - 1]));
    else if (key === 'Home') void focusKeyed(getKey(list[0]));
    else if (key === 'End') void focusKeyed(getKey(list[list.length - 1]));
    else return;
    event.preventDefault();
  }

  function onPointerdown(event, item, index) {
    if (disabled || mode) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const row = event.currentTarget.closest('[data-sortable-row]');
    if (!row) return;
    press = pressDrag(event, {
      source: row,
      host: root,
      immediate: handle,
      ghostClass: 'z-menu cursor-grabbing border-ink-soft bg-surface shadow-overlay',
      onStart: () => pickUp(item, index, 'pointer'),
      onMove: ({ center }) => {
        if (!draft) return;
        const rows = [...listElement.querySelectorAll(':scope > [data-sortable-row]')];
        shift(slotIndex(rows, indexOf(carried), center, horizontal, horizontal && isRtl(listElement)));
      },
      onDrop: drop,
      onCancel: cancel,
    });
  }

  // Leaving the list with a row in hand puts it back rather than dropping it
  // somewhere the person did not choose. The check waits a turn because a row
  // moved in the DOM loses focus for a moment before it is given it back.
  function onFocusout() {
    if (mode !== 'keyboard') return;
    setTimeout(() => {
      if (mode === 'keyboard' && root && !root.contains(document.activeElement)) cancel();
    }, 0);
  }

  onDestroy(() => press?.cancel(false));

  $: controlFocus =
    'outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]';
</script>

<div bind:this={root} class="relative {className}" on:focusout={onFocusout}>
  <!-- The role is spelled out because Safari drops list semantics from a list without bullets. -->
  <!-- svelte-ignore a11y-no-redundant-roles -->
  <ul
    bind:this={listElement}
    role="list"
    aria-label={label || undefined}
    class="relative flex {horizontal ? 'flex-row gap-2 overflow-x-auto' : 'flex-col gap-1'}"
  >
    {#each list as item, index (getKey(item))}
      {@const key = getKey(item)}
      {@const isCarried = carried === key}
      {@const placeholder = isCarried && mode === 'pointer'}
      <!-- svelte-ignore a11y-no-redundant-roles -->
      <li
        animate:listFlip
        role="listitem"
        data-sortable-row
        class="relative flex min-h-10 shrink-0 items-center gap-1 rounded-ui border text-sm text-ink transition-[border-color,background-color,box-shadow] duration-fast {handle
          ? 'ps-1 pe-3'
          : ''} {placeholder
          ? 'border-dashed border-line-control bg-surface'
          : isCarried
            ? 'border-ink-soft bg-surface shadow-lift forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
            : 'border-line bg-canvas'}"
      >
        {#if handle}
          <button
            type="button"
            data-sortable-control
            class="inline-flex h-8 w-6 shrink-0 touch-none items-center justify-center rounded-ui text-ink-soft transition-colors duration-fast max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11 disabled:cursor-not-allowed disabled:opacity-40 {mode ===
            'pointer'
              ? 'cursor-grabbing'
              : 'cursor-grab hover:bg-surface hover:text-ink'} {controlFocus} {placeholder ? 'invisible' : ''}"
            aria-label="{grabLabel}, {itemLabel(item)}"
            tabindex={focusKey === key ? 0 : -1}
            {disabled}
            on:pointerdown={(event) => onPointerdown(event, item, index)}
            on:keydown={(event) => onKeydown(event, item, index)}
            on:focus={() => (focusKey = key)}
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="9" cy="6" r="1.5" />
              <circle cx="15" cy="6" r="1.5" />
              <circle cx="9" cy="12" r="1.5" />
              <circle cx="15" cy="12" r="1.5" />
              <circle cx="9" cy="18" r="1.5" />
              <circle cx="15" cy="18" r="1.5" />
            </svg>
          </button>
          <div class="min-w-0 flex-1 py-1.5 {placeholder ? 'invisible' : ''}">
            <slot name="item" {item} {index} dragging={isCarried}>{itemLabel(item)}</slot>
          </div>
        {:else}
          <!-- The long press needs the browser's own scrolling, so the row keeps touch-action. -->
          <div
            role="button"
            data-sortable-control
            class="flex min-h-10 min-w-0 flex-1 select-none items-center rounded-ui px-3 py-1.5 max-sm:min-h-11 touch:min-h-11 {disabled
              ? 'cursor-not-allowed opacity-40'
              : mode === 'pointer'
                ? 'cursor-grabbing'
                : 'cursor-grab'} {controlFocus}"
            style="-webkit-touch-callout: none"
            aria-label="{grabLabel}, {itemLabel(item)}"
            aria-disabled={disabled ? 'true' : undefined}
            tabindex={focusKey === key ? 0 : -1}
            on:pointerdown={(event) => onPointerdown(event, item, index)}
            on:keydown={(event) => onKeydown(event, item, index)}
            on:focus={() => (focusKey = key)}
          >
            <div class="min-w-0 flex-1 {placeholder ? 'invisible' : ''}">
              <slot name="item" {item} {index} dragging={isCarried}>{itemLabel(item)}</slot>
            </div>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  <LiveRegion bind:this={region} />
</div>

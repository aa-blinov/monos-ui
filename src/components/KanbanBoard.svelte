<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Columns of cards that move within a column and between columns, by pointer
   * or by keyboard. `columns` is bindable, `[{ id, title, items: [] }]`, and
   * changes only when a card is dropped; `change` reports
   * `{ columns, item, from: { column, index }, to: { column, index } }` with
   * column ids, when the card really moved.
   *
   * The whole card is the handle. A mouse drags after a few pixels; a finger
   * rests on the card briefly first, so a swipe still scrolls the board.
   * Keyboard: the board is one roving tab stop; arrows walk between cards;
   * Space or Enter picks a card up, Up/Down move it within its column,
   * Left/Right carry it to the next column, Space or Enter drops it and Escape
   * puts it back. Every step is spoken through a polite live region; the
   * `announce*` props receive the column's title as their last argument.
   *
   * On a narrow screen the columns scroll sideways and snap; from `md` they
   * share the width. Slots: `card` (`item`, `column`, `dragging`) and
   * `column-header` (`column`, `count`). A card is a button, so what the slot
   * draws should not hold its own controls.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import LiveRegion from './LiveRegion.svelte';
  import { listFlip } from '../motion.js';
  import { clamp, defaultItemLabel, defaultKey, nearestIndex, pressDrag, slotIndex } from '../sortable.js';
  import { logicalKey } from '../floating.js';

  export let columns = [];
  export let getKey = defaultKey;
  export let label = '';
  export let disabled = false;
  export let grabLabel = 'Drag to move';
  export let emptyLabel = 'No cards';
  export let itemLabel = defaultItemLabel;
  export let announceGrab = (item, position, total, column) =>
    `${itemLabel(item)}, picked up in ${column}. Position ${position} of ${total}. Use the arrow keys to move, Space to drop, Escape to cancel.`;
  export let announceMove = (item, position, total, column) =>
    `${itemLabel(item)}, moved to ${column}, position ${position} of ${total}.`;
  export let announceDrop = (item, position, total, column) =>
    `${itemLabel(item)}, dropped in ${column}, position ${position} of ${total}.`;
  export let announceCancel = (item, position, column) =>
    `Move cancelled. ${itemLabel(item)} returned to ${column}, position ${position}.`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = `ui-kanban-${++counter}`;

  let root;
  let region;
  // The board on screen while a card is carried; `columns` only changes on a drop.
  let draft = null;
  let carried = undefined;
  let mode = null;
  let origin = null;
  let focusKey = undefined;
  let press = null;

  $: board = draft ?? columns;
  $: if (!locate(focusKey, board)) focusKey = firstKey(board);
  $: here = carried === undefined ? null : locate(carried, board);

  function firstKey(cols) {
    for (const column of cols) if (column.items?.length) return getKey(column.items[0]);
    return undefined;
  }

  function locate(key, cols = board) {
    if (key === undefined) return null;
    for (let column = 0; column < cols.length; column += 1) {
      const index = (cols[column].items || []).findIndex((item) => getKey(item) === key);
      if (index >= 0) return { column, index };
    }
    return null;
  }

  function titleOf(column) {
    return String(column?.title ?? column?.id ?? '');
  }

  function say(text) {
    region?.announce(text);
  }

  function clone(cols) {
    return cols.map((column) => ({ ...column, items: (column.items || []).slice() }));
  }

  async function focusKeyed(key) {
    focusKey = key;
    await tick();
    const card = [...(root?.querySelectorAll('[data-kanban-control]') || [])].find(
      (element) => element.dataset.cardKey === String(key),
    );
    if (!card) return;
    if (document.activeElement !== card) card.focus();
    // A keyed card that moved column keeps its element and its focus, so the
    // browser does not scroll to it; a narrow board would carry it off screen.
    card.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  function pickUp(item, column, index, how) {
    draft = clone(columns);
    carried = getKey(item);
    focusKey = carried;
    mode = how;
    origin = { column, index };
    say(announceGrab(item, index + 1, draft[column].items.length, titleOf(draft[column])));
  }

  function place(column, index) {
    const at = locate(carried);
    if (!at) return;
    const target = clamp(column, 0, draft.length - 1);
    const next = clone(draft);
    const [item] = next[at.column].items.splice(at.index, 1);
    const to = clamp(index, 0, next[target].items.length);
    next[target].items.splice(to, 0, item);
    if (target !== at.column || to !== at.index) draft = next;
    if (mode === 'keyboard') {
      say(announceMove(item, to + 1, next[target].items.length, titleOf(next[target])));
      void focusKeyed(carried);
    }
  }

  function finish() {
    draft = null;
    carried = undefined;
    mode = null;
    origin = null;
    press = null;
  }

  function drop() {
    if (!draft) return;
    const how = mode;
    const key = carried;
    const at = locate(key);
    const start = origin;
    const item = draft[at.column].items[at.index];
    const total = draft[at.column].items.length;
    const title = titleOf(draft[at.column]);
    const moved = at.column !== start.column || at.index !== start.index;
    const before = columns;
    columns = draft;
    finish();
    say(announceDrop(item, at.index + 1, total, title));
    if (moved) {
      dispatch('change', {
        columns,
        item,
        from: { column: before[start.column].id, index: start.index },
        to: { column: columns[at.column].id, index: at.index },
      });
    }
    if (how === 'keyboard') void focusKeyed(key);
  }

  function cancel() {
    if (!draft) return;
    const how = mode;
    const key = carried;
    const start = origin;
    const item = columns[start.column].items[start.index];
    finish();
    say(announceCancel(item, start.index + 1, titleOf(columns[start.column])));
    if (how === 'keyboard') void focusKeyed(key);
  }

  // Walking sideways lands on the card at the same height in the next column that has any.
  function neighbour(column, index, step) {
    for (let next = column + step; next >= 0 && next < board.length; next += step) {
      const items = board[next].items || [];
      if (items.length) return getKey(items[Math.min(index, items.length - 1)]);
    }
    return undefined;
  }

  function onKeydown(event, item, column, index) {
    if (disabled || mode === 'pointer') return;
    const key = logicalKey(event);
    const items = board[column].items;
    if (mode === 'keyboard') {
      if (key === 'ArrowDown') place(column, index + 1);
      else if (key === 'ArrowUp') place(column, index - 1);
      else if (key === 'ArrowRight') place(column + 1, index);
      else if (key === 'ArrowLeft') place(column - 1, index);
      else if (key === 'Home') place(column, 0);
      else if (key === 'End') place(column, items.length - 1);
      else if (key === ' ' || key === 'Enter') drop();
      else if (key === 'Escape') cancel();
      else return;
      event.preventDefault();
      // An Escape that puts a card back must not also close the dialog around the board.
      event.stopPropagation();
      return;
    }
    let target;
    if (key === ' ' || key === 'Enter') {
      pickUp(item, column, index, 'keyboard');
      event.preventDefault();
      return;
    }
    if (key === 'ArrowDown') target = items[index + 1] && getKey(items[index + 1]);
    else if (key === 'ArrowUp') target = items[index - 1] && getKey(items[index - 1]);
    else if (key === 'ArrowRight') target = neighbour(column, index, 1);
    else if (key === 'ArrowLeft') target = neighbour(column, index, -1);
    else if (key === 'Home') target = getKey(items[0]);
    else if (key === 'End') target = getKey(items[items.length - 1]);
    else return;
    event.preventDefault();
    if (target !== undefined) void focusKeyed(target);
  }

  function onPointerdown(event, item, column, index) {
    if (disabled || mode) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const card = event.currentTarget.closest('[data-kanban-card]');
    if (!card) return;
    press = pressDrag(event, {
      source: card,
      host: root,
      ghostClass: 'z-menu rounded-ui rotate-1 cursor-grabbing shadow-overlay motion-reduce:rotate-0',
      onStart: () => pickUp(item, column, index, 'pointer'),
      onMove: ({ pointer, center }) => {
        if (!draft) return;
        const lists = [...root.querySelectorAll('[data-kanban-list]')];
        const target = nearestIndex(lists, pointer, true);
        if (target < 0) return;
        const at = locate(carried);
        const cards = [...lists[target].querySelectorAll(':scope > [data-kanban-card]')];
        place(target, slotIndex(cards, target === at.column ? at.index : -1, center, false));
      },
      onDrop: drop,
      onCancel: cancel,
    });
  }

  // Leaving the board with a card in hand puts it back. The check waits a turn
  // because a card moved to another column is redrawn and refocused.
  function onFocusout() {
    if (mode !== 'keyboard') return;
    setTimeout(() => {
      if (mode === 'keyboard' && root && !root.contains(document.activeElement)) cancel();
    }, 0);
  }

  onDestroy(() => press?.cancel(false));
</script>

<div
  bind:this={root}
  role="group"
  aria-label={label || undefined}
  class="relative flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:snap-none {className}"
  on:focusout={onFocusout}
>
  {#each board as column, columnIndex (column.id)}
    {@const target = here?.column === columnIndex}
    <section
      aria-labelledby="{uid}-{column.id}"
      class="flex w-[min(85%,18rem)] shrink-0 snap-start flex-col rounded-ui border p-2 transition-[border-color,background-color] duration-fast md:w-auto md:min-w-[14rem] md:flex-1 md:shrink {target
        ? 'border-ink-faint bg-surface forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
        : 'border-line bg-canvas'}"
    >
      <h3 id="{uid}-{column.id}" class="flex items-center justify-between gap-2 px-1 pb-2 text-xs font-bold text-ink">
        <slot name="column-header" {column} count={column.items?.length ?? 0}>
          <span class="truncate uppercase tracking-widest" dir="auto">{column.title}</span>
          <span class="shrink-0 text-whisper tabular-nums text-ink-soft">{column.items?.length ?? 0}</span>
        </slot>
      </h3>
      <!-- The role is spelled out because Safari drops list semantics from a list without bullets. -->
      <!-- svelte-ignore a11y-no-redundant-roles -->
      <ul
        role="list"
        data-kanban-list
        aria-labelledby="{uid}-{column.id}"
        class="relative flex min-h-16 flex-1 flex-col gap-2"
      >
        {#each column.items || [] as item, index (getKey(item))}
          {@const key = getKey(item)}
          {@const isCarried = carried === key}
          {@const placeholder = isCarried && mode === 'pointer'}
          <!-- svelte-ignore a11y-no-redundant-roles -->
          <li animate:listFlip role="listitem" data-kanban-card class="relative">
            <div
              role="button"
              data-kanban-control
              data-card-key={String(key)}
              aria-label="{grabLabel}, {itemLabel(item)}"
              aria-disabled={disabled ? 'true' : undefined}
              tabindex={focusKey === key ? 0 : -1}
              class="block min-h-11 select-none rounded-ui border p-3 text-sm text-ink outline-none transition-[border-color,background-color,box-shadow] duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] {placeholder
                ? 'border-dashed border-line-control bg-canvas'
                : isCarried
                  ? 'border-ink-soft bg-surface shadow-lift forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
                  : 'border-line bg-surface shadow-rest hover:border-line-strong'} {disabled
                ? 'cursor-not-allowed opacity-40'
                : mode === 'pointer'
                  ? 'cursor-grabbing'
                  : 'cursor-grab'}"
              style="-webkit-touch-callout: none"
              on:pointerdown={(event) => onPointerdown(event, item, columnIndex, index)}
              on:keydown={(event) => onKeydown(event, item, columnIndex, index)}
              on:focus={() => (focusKey = key)}
            >
              <div class={placeholder ? 'invisible' : ''}>
                <slot name="card" {item} {column} dragging={isCarried}>{itemLabel(item)}</slot>
              </div>
            </div>
          </li>
        {/each}
      </ul>
      {#if !(column.items || []).length}
        <p
          class="pointer-events-none -mt-16 flex min-h-16 items-center justify-center px-2 text-xs text-ink-faint"
          aria-hidden="true"
        >
          {emptyLabel}
        </p>
      {/if}
    </section>
  {/each}
  <LiveRegion bind:this={region} />
</div>

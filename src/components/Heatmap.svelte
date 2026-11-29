<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Values over two labelled axes as shades of one colour: hours by weekday,
   * activity by week, errors by service and day. `rows` and `columns` are the
   * labels and `values[row][column]` the numbers; a null value is an empty,
   * outlined cell. `min` and `max` pin the scale; otherwise it spans the data.
   *
   * It is a real table with the grid pattern: one stop for the keyboard, arrows
   * move between cells (in the reading direction), Home and End go to the
   * ends of a row and Ctrl+Home/Ctrl+End to the first and last cell. A screen
   * reader hears the row, the column and the value; the tooltip shows the same
   * on hover and focus. Enter or a click dispatches `select`.
   *
   * `columnStep` shows every n-th column heading, for long runs such as weeks;
   * the hidden ones stay in the table for a screen reader. `lowLabel` and
   * `highLabel` name the ends of the scale under the grid.
   */
  import { createEventDispatcher } from 'svelte';
  import { logicalKey } from '../floating.js';
  import { makeFormatter } from '../chart.js';

  export let rows = [];
  export let columns = [];
  export let values = [];
  export let label = '';
  export let description = '';
  export let min = null;
  export let max = null;
  export let format = null;
  export let locale = undefined;
  export let cellSize = 28;
  export let columnStep = 1;
  export let lowLabel = 'Less';
  export let highLabel = 'More';
  export let missingLabel = 'no value';
  export let emptyLabel = 'No data';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const captionId = `ui-heatmap-caption-${uid}`;

  let table;
  let frame;
  let cursor = [0, 0];
  let tip = null;

  $: fmt = makeFormatter(format, locale);
  $: valueAt = (r, c) => {
    const value = values?.[r]?.[c];
    return value === null || value === undefined || value === '' ? null : Number(value);
  };
  $: finite = rows.flatMap((_, r) => columns.map((__, c) => valueAt(r, c))).filter((value) => Number.isFinite(value));
  $: low = min ?? (finite.length ? Math.min(...finite) : 0);
  $: high = max ?? (finite.length ? Math.max(...finite) : 1);
  // The faintest shade still reads as a filled cell, apart from an empty one.
  $: shade = (value) => {
    if (!Number.isFinite(value)) return null;
    const t = high > low ? Math.min(1, Math.max(0, (value - low) / (high - low))) : 1;
    return Math.round(12 + t * 88);
  };
  $: text = (r, c) => (Number.isFinite(valueAt(r, c)) ? fmt(valueAt(r, c)) : missingLabel);

  // A shorter grid keeps the stop on a cell that still exists.
  $: clampCursor(rows.length, columns.length);
  function clampCursor(rowCount, columnCount) {
    const r = Math.min(cursor[0], Math.max(0, rowCount - 1));
    const c = Math.min(cursor[1], Math.max(0, columnCount - 1));
    if (r !== cursor[0] || c !== cursor[1]) cursor = [r, c];
  }

  function cellAt(r, c) {
    return table?.querySelector(`[data-cell="${r}-${c}"]`);
  }

  function show(r, c) {
    const cell = cellAt(r, c);
    if (!cell || !frame) return;
    // The tooltip sits outside the scrolling box, which would clip it.
    const box = cell.getBoundingClientRect();
    const outer = frame.getBoundingClientRect();
    tip = {
      text: `${rows[r]}, ${columns[c]}: ${text(r, c)}`,
      left: box.left - outer.left + box.width / 2,
      top: box.top - outer.top,
    };
  }

  function hide() {
    tip = null;
  }

  function move(r, c) {
    cursor = [r, c];
    cellAt(r, c)?.focus();
  }

  function onKeydown(event, r, c) {
    const lastRow = rows.length - 1;
    const lastColumn = columns.length - 1;
    const key = logicalKey(event);
    let next = null;
    if (key === 'ArrowRight') next = [r, Math.min(lastColumn, c + 1)];
    else if (key === 'ArrowLeft') next = [r, Math.max(0, c - 1)];
    else if (key === 'ArrowDown') next = [Math.min(lastRow, r + 1), c];
    else if (key === 'ArrowUp') next = [Math.max(0, r - 1), c];
    else if (key === 'Home') next = event.ctrlKey || event.metaKey ? [0, 0] : [r, 0];
    else if (key === 'End') next = event.ctrlKey || event.metaKey ? [lastRow, lastColumn] : [r, lastColumn];
    else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      choose(r, c);
      return;
    }
    if (!next) return;
    event.preventDefault();
    move(next[0], next[1]);
  }

  function choose(r, c) {
    cursor = [r, c];
    dispatch('select', { row: r, column: c, value: valueAt(r, c) });
  }

  const legendSteps = [12, 34, 56, 78, 100];
</script>

<figure class="m-0 min-w-0 {className}" aria-label={label || undefined}>
  {#if description}
    <figcaption class="mb-2 text-xs text-ink-soft">{description}</figcaption>
  {/if}
  {#if !rows.length || !columns.length}
    <div
      class="flex h-32 items-center justify-center rounded-ui border border-dashed border-line text-xs text-ink-faint"
    >
      {emptyLabel}
    </div>
  {:else}
    <div bind:this={frame} class="relative max-w-full">
      <div class="max-w-full overflow-x-auto pb-1" on:scroll={hide}>
        <table
          bind:this={table}
          role="grid"
          aria-labelledby={label ? captionId : undefined}
          class="border-separate text-xs"
          style="border-spacing: 3px"
        >
          {#if label}<caption id={captionId} class="sr-only">{label}</caption>{/if}
          <thead>
            <tr>
              <td aria-hidden="true"></td>
              {#each columns as column, c (c)}
                <th
                  scope="col"
                  class="p-0 pb-1 text-center align-bottom font-normal text-ink-faint"
                  style="min-width: {cellSize}px; max-width: {cellSize}px"
                >
                  {#if c % Math.max(1, columnStep) === 0}
                    <span class="block overflow-visible whitespace-nowrap">{column}</span>
                  {:else}
                    <span class="sr-only">{column}</span>
                  {/if}
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each rows as row, r (r)}
              <tr>
                <th scope="row" class="whitespace-nowrap p-0 pe-2 text-end font-normal text-ink-soft">{row}</th>
                {#each columns as _, c (c)}
                  <td
                    data-cell="{r}-{c}"
                    role="gridcell"
                    tabindex={cursor[0] === r && cursor[1] === c ? 0 : -1}
                    class="cursor-pointer rounded-[3px] p-0 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ui-focus)] {shade(
                      valueAt(r, c),
                    ) === null
                      ? 'border border-dashed border-line'
                      : ''}"
                    data-shade={shade(valueAt(r, c)) ?? undefined}
                    style:width="{cellSize}px"
                    style:height="{cellSize}px"
                    style:background={shade(valueAt(r, c)) === null
                      ? undefined
                      : `color-mix(in srgb, var(--ui-chart-1) ${shade(valueAt(r, c))}%, transparent)`}
                    on:pointerenter={() => show(r, c)}
                    on:pointerleave={hide}
                    on:focus={() => {
                      cursor = [r, c];
                      show(r, c);
                    }}
                    on:blur={hide}
                    on:click={() => choose(r, c)}
                    on:keydown={(event) => onKeydown(event, r, c)}
                  >
                    <span class="sr-only">{text(r, c)}</span>
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if tip}
        <div
          class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-ui border border-line bg-canvas px-2 py-1 text-xs text-ink shadow-lift"
          style="left: {tip.left}px; top: {tip.top - 6}px"
          aria-hidden="true"
        >
          {tip.text}
        </div>
      {/if}
    </div>
    <div class="mt-2 flex items-center gap-1.5 text-xs text-ink-faint" aria-hidden="true">
      <span>{lowLabel}</span>
      {#each legendSteps as step (step)}
        <span
          class="inline-block h-3 w-3 rounded-[3px]"
          style="background: color-mix(in srgb, var(--ui-chart-1) {step}%, transparent)"
        ></span>
      {/each}
      <span>{highLabel}</span>
      {#if finite.length}
        <bdi class="ms-2 tabular-nums">{fmt(low)} – {fmt(high)}</bdi>
      {/if}
    </div>
  {/if}
</figure>

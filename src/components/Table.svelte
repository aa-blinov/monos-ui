<script>
  /**
   * A data table with sortable headers and optional selection. Sorting is
   * controlled through `sort` (bindable) and done here by the column key unless
   * `manualSort` is set; selection is a bindable array of row keys.
   *
   * Cells can be plain `row[column.key]` or a `cell` slot:
   *
   *   <Table {columns} {rows}>
   *     <svelte:fragment slot="cell" let:row let:column>{row[column.key]}</svelte:fragment>
   *   </Table>
   *
   * A row action belongs in a cell, not on the row: a clickable <tr> is not a
   * keyboard control.
   *
   * `resizable` gives each header a splitter (drag, or the arrows when it has
   * focus; Enter or a double click resets) and `widths` (bindable, px by key)
   * holds the result. `hiddenColumns` (bindable keys) hides columns, and
   * `columnsMenu` draws the menu a person uses to choose them. `virtual` draws
   * only the rows in view of a `height`-tall body with rows `rowHeight` tall;
   * `aria-rowcount` and `aria-rowindex` keep the real size and position spoken.
   */
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';
  import Popover from './Popover.svelte';
  import { isRtl, logicalKey } from '../floating.js';

  export let columns = [];
  export let rows = [];
  export let rowKey = 'id';
  export let caption = '';
  export let density = 'comfortable';
  export let selectable = false;
  export let selected = [];
  export let sort = null;
  export let manualSort = false;
  export let stickyHeader = true;
  export let emptyLabel = 'No rows';
  export let selectAllLabel = 'Select all rows';
  export let selectRowLabel = (row, index) => `Select row ${index + 1}`;
  export let resizable = false;
  export let widths = {};
  export let minColumnWidth = 64;
  export let resizeLabel = (column) => `Resize ${column.label}`;
  export let hiddenColumns = [];
  export let columnsMenu = false;
  export let columnsLabel = 'Columns';
  export let virtual = false;
  export let rowHeight = 40;
  export let height = 400;
  export let overscan = 6;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  const aligns = {
    left: 'text-start',
    center: 'text-center',
    right: 'text-end',
  };

  const pads = {
    comfortable: 'py-2.5',
    compact: 'py-1.5',
  };

  // Without a key a row is known by its place in `rows`, not in the sorted
  // list, so a checked row stays checked when the order changes.
  $: positions = new Map(rows.map((row, index) => [row, index]));
  function keyOf(row, map = positions) {
    if (typeof rowKey === 'function') return rowKey(row);
    return row?.[rowKey] ?? map.get(row);
  }

  function valueOf(row, column) {
    return row?.[column.key];
  }

  $: sortedRows = (() => {
    if (!sort || manualSort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return rows;
    const direction = sort.direction === 'desc' ? -1 : 1;
    return [...rows].sort((a, b) => {
      const left = column.sortValue ? column.sortValue(a) : valueOf(a, column);
      const right = column.sortValue ? column.sortValue(b) : valueOf(b, column);
      if (left == null && right == null) return 0;
      if (left == null) return 1;
      if (right == null) return -1;
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * direction;
      return String(left).localeCompare(String(right), undefined, { numeric: true }) * direction;
    });
  })();

  $: keys = sortedRows.map((row) => keyOf(row, positions));
  $: visibleColumns = columns.filter((column) => !hiddenColumns.includes(column.key));
  $: span = visibleColumns.length + (selectable ? 1 : 0);

  // Only the rows in view are drawn when `virtual`; spacer rows keep the scroll height.
  let scrollTop = 0;
  $: first = virtual ? Math.max(0, Math.floor(scrollTop / rowHeight) - overscan) : 0;
  $: last = virtual
    ? Math.min(sortedRows.length, Math.ceil((scrollTop + height) / rowHeight) + overscan)
    : sortedRows.length;
  $: windowRows = sortedRows.slice(first, last).map((row, offset) => ({ row, index: first + offset }));

  function toggleColumn(key) {
    // A table always keeps one column; hiding the last would leave nothing to read.
    if (!hiddenColumns.includes(key) && visibleColumns.length <= 1) return;
    hiddenColumns = hiddenColumns.includes(key)
      ? hiddenColumns.filter((item) => item !== key)
      : [...hiddenColumns, key];
    dispatch('columns', hiddenColumns);
  }

  let resizing = null;
  // The drawn width of each column, so a separator always says where it stands.
  let measured = {};
  // Reactive, so the template redraws a column when `widths` changes.
  $: widthOf = (column) => (widths[column.key] ? `${widths[column.key]}px` : column.width);
  function startResize(event, column) {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const header = event.currentTarget.closest('th');
    resizing = { key: column.key, x: event.clientX, width: header.offsetWidth, rtl: isRtl(header) };
  }
  function moveResize(event) {
    if (!resizing) return;
    // The end edge is on the left in right-to-left text, so a drag leftwards widens.
    const moved = event.clientX - resizing.x;
    setWidth(resizing.key, resizing.width + (resizing.rtl ? -moved : moved));
  }
  function endResize() {
    if (!resizing) return;
    dispatch('resize', { key: resizing.key, width: widths[resizing.key] });
    resizing = null;
  }
  function setWidth(key, width) {
    widths = { ...widths, [key]: Math.round(Math.max(minColumnWidth, width)) };
  }
  function resizeKey(event, column) {
    const header = event.currentTarget.closest('th');
    const current = widths[column.key] || header.offsetWidth;
    const step = event.shiftKey ? 64 : 16;
    if (logicalKey(event) === 'ArrowLeft') setWidth(column.key, current - step);
    else if (logicalKey(event) === 'ArrowRight') setWidth(column.key, current + step);
    else if (event.key === 'Enter') resetWidth(column.key);
    else return;
    event.preventDefault();
    dispatch('resize', { key: column.key, width: widths[column.key] });
  }
  function resetWidth(key) {
    const next = { ...widths };
    delete next[key];
    widths = next;
  }
  $: allSelected = selectable && keys.length > 0 && keys.every((key) => selected.includes(key));
  $: someSelected = selectable && keys.some((key) => selected.includes(key));

  function nextSort(column) {
    if (!column.sortable) return;
    let next;
    if (sort?.key !== column.key) next = { key: column.key, direction: 'asc' };
    else if (sort.direction === 'asc') next = { key: column.key, direction: 'desc' };
    else next = null;
    sort = next;
    dispatch('sort', next);
  }

  function toggleAll() {
    selected = allSelected ? [] : keys;
    dispatch('select', selected);
  }

  function toggleRow(row) {
    const key = keyOf(row);
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    selected = [...next];
    dispatch('select', selected);
  }

  function ariaSort(column, current) {
    if (!current || current.key !== column.key) return 'none';
    return current.direction === 'desc' ? 'descending' : 'ascending';
  }
</script>

{#if columnsMenu}
  <div class="mb-2 flex justify-end">
    <Popover label={columnsLabel} align="end" width="sm">
      <svelte:fragment slot="trigger" let:toggle let:triggerProps>
        <Button variant="secondary" size="sm" on:click={toggle} {...triggerProps}>{columnsLabel}</Button>
      </svelte:fragment>
      <fieldset class="space-y-1">
        <legend class="sr-only">{columnsLabel}</legend>
        {#each columns as column (column.key)}
          <Checkbox checked={!hiddenColumns.includes(column.key)} on:change={() => toggleColumn(column.key)}
            >{column.label}</Checkbox
          >
        {/each}
      </fieldset>
    </Popover>
  </div>
{/if}
<div
  class="w-full overflow-x-auto rounded-ui border border-line {virtual ? 'overflow-y-auto' : ''} {className}"
  style={virtual ? `max-height: ${height}px` : undefined}
  on:scroll={(event) => virtual && (scrollTop = event.currentTarget.scrollTop)}
>
  <table
    class="w-full border-collapse text-start text-sm text-ink {resizable ? 'table-fixed' : ''}"
    aria-rowcount={virtual ? sortedRows.length + 1 : undefined}
  >
    {#if caption}
      <caption class="sr-only">{caption}</caption>
    {/if}
    <thead class="{stickyHeader ? 'sticky top-0 z-10' : ''} bg-canvas">
      <tr class="border-b border-line" aria-rowindex={virtual ? 1 : undefined}>
        {#if selectable}
          <th scope="col" class="w-10 px-3 {pads[density] || pads.comfortable}">
            <Checkbox
              ariaLabel={selectAllLabel}
              checked={allSelected}
              indeterminate={someSelected && !allSelected}
              on:change={toggleAll}
            />
          </th>
        {/if}
        {#each visibleColumns as column, columnIndex (column.key)}
          <th
            scope="col"
            aria-sort={column.sortable ? ariaSort(column, sort) : undefined}
            style={widthOf(column) ? `width: ${widthOf(column)}` : undefined}
            bind:offsetWidth={measured[column.key]}
            class="relative px-3 {pads[density] ||
              pads.comfortable} text-whisper font-bold uppercase tracking-widest text-ink-faint {aligns[column.align] ||
              aligns.left}"
          >
            {#if column.sortable}
              <button
                type="button"
                class="inline-flex items-center gap-1 text-start uppercase transition-colors duration-fast hover:text-ink max-sm:min-h-11 touch:min-h-11"
                on:click={() => nextSort(column)}
              >
                {column.label}
                <svg
                  class="h-3 w-3 shrink-0 {sort?.key === column.key ? 'opacity-100' : 'opacity-30'} {sort?.key ===
                    column.key && sort.direction === 'desc'
                    ? '-rotate-180'
                    : ''}"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 14 6-6 6 6"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            {:else}
              {column.label}
            {/if}
            {#if resizable}
              <!-- A focusable separator is the WAI-ARIA window splitter; here it sizes one column. -->
              <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
              <span
                role="separator"
                tabindex="0"
                aria-orientation="vertical"
                aria-label={resizeLabel(column)}
                aria-valuenow={widths[column.key] || measured[column.key] || minColumnWidth}
                aria-valuemin={minColumnWidth}
                class="group absolute inset-y-0 z-[1] flex w-3 cursor-col-resize touch-none outline-none touch:w-6 {columnIndex ===
                visibleColumns.length - 1
                  ? 'end-0 justify-end'
                  : '-end-1.5 justify-center touch:-end-3'}"
                on:pointerdown={(event) => startResize(event, column)}
                on:pointermove={moveResize}
                on:pointerup={endResize}
                on:pointercancel={endResize}
                on:dblclick={() => resetWidth(column.key)}
                on:keydown={(event) => resizeKey(event, column)}
              >
                <span
                  class="h-full w-px transition-colors duration-fast {resizing?.key === column.key
                    ? 'bg-ink-soft'
                    : 'bg-transparent group-hover:bg-line-strong group-focus-visible:bg-ink-soft'} forced-colors:bg-[CanvasText]"
                  aria-hidden="true"
                ></span>
              </span>
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#if sortedRows.length === 0}
        <tr>
          <td colspan={span} class="px-3 py-8 text-center text-xs text-ink-faint">
            {#if $$slots.empty}
              <slot name="empty" />
            {:else}
              {emptyLabel}
            {/if}
          </td>
        </tr>
      {:else}
        {#if virtual && first > 0}
          <tr aria-hidden="true" style="height: {first * rowHeight}px"><td colspan={span}></td></tr>
        {/if}
        {#each windowRows as { row, index } (keyOf(row, positions))}
          <tr
            class="border-b border-line last:border-b-0 hover:bg-surface"
            aria-rowindex={virtual ? index + 2 : undefined}
            style={virtual ? `height: ${rowHeight}px` : undefined}
          >
            {#if selectable}
              <td class="px-3 {pads[density] || pads.comfortable}">
                <Checkbox
                  ariaLabel={selectRowLabel(row, index)}
                  checked={selected.includes(keyOf(row, positions))}
                  on:change={() => toggleRow(row)}
                />
              </td>
            {/if}
            {#each visibleColumns as column (column.key)}
              <td class="px-3 {pads[density] || pads.comfortable} {aligns[column.align] || aligns.left} text-ink-soft">
                {#if $$slots.cell}
                  <slot name="cell" {row} {column} value={valueOf(row, column)} />
                {:else}
                  {valueOf(row, column) ?? ''}
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
        {#if virtual && last < sortedRows.length}
          <tr aria-hidden="true" style="height: {(sortedRows.length - last) * rowHeight}px"><td colspan={span}></td></tr
          >
        {/if}
      {/if}
    </tbody>
  </table>
</div>

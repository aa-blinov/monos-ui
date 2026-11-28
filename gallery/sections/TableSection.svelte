<script>
  import { InlineEdit, Table } from '../../src/index.js';

  let tableSort = { key: 'name', direction: 'asc' };
  let tableSelected = [];

  const tableColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'kind', label: 'Kind' },
    { key: 'size', label: 'Size', align: 'right', sortable: true },
  ];

  const tableRows = [
    { id: 'board', name: 'Board', kind: 'View', size: 12 },
    { id: 'today', name: 'Today', kind: 'View', size: 4 },
    { id: 'archive', name: 'Archive', kind: 'Folder', size: 128 },
  ];

  // Two thousand rows: only the ones in view are in the page.
  const kinds = ['Note', 'Folder', 'View', 'Template'];
  let logRows = Array.from({ length: 2000 }, (_, index) => ({
    id: `n${index + 1}`,
    name: `Note ${String(index + 1).padStart(4, '0')}`,
    kind: kinds[index % kinds.length],
    words: ((index * 7919) % 2400) + 40,
    folder: ['Inbox', 'Home', 'Work', 'Archive'][(index * 3) % 4],
  }));
  let logSort = null;
  let logWidths = { name: 220 };
  let logHidden = ['folder'];

  const logColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'kind', label: 'Kind' },
    { key: 'folder', label: 'Folder' },
    { key: 'words', label: 'Words', align: 'right', sortable: true },
  ];

  function rename(row, value) {
    logRows = logRows.map((item) => (item.id === row.id ? { ...item, name: value } : item));
  }
</script>

<section id="table" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Table</h2>
  <p class="mt-1 text-xs text-ink-soft">
    Sortable headers, selection, a sticky header. Cell content comes through one slot.
  </p>
  <div class="mt-4">
    <Table
      columns={tableColumns}
      rows={tableRows}
      bind:sort={tableSort}
      bind:selected={tableSelected}
      selectable
      caption="Files in this folder"
    >
      <svelte:fragment slot="cell" let:column let:value>
        {#if column.key === 'name'}
          <span class="font-bold text-ink">{value}</span>
        {:else if column.key === 'size'}
          {value} MB
        {:else}
          {value}
        {/if}
      </svelte:fragment>
    </Table>
  </div>
  <p class="mt-2 text-whisper uppercase tracking-widest text-ink-faint">
    {tableSelected.length} selected, sorted by {tableSort ? `${tableSort.key} ${tableSort.direction}` : 'nothing'}
  </p>
</section>

<section id="table-large" class="mt-10 scroll-mt-20">
  <h3 class="text-sm font-bold">A large table</h3>
  <p class="mt-1 max-w-2xl text-xs text-ink-soft">
    Columns resize by dragging the header edge or with the arrow keys on it; the Columns menu hides and shows them; only
    the rows in view are drawn. A name is edited where it stands: click it, or press Enter or F2.
  </p>
  <div class="mt-4">
    <Table
      columns={logColumns}
      rows={logRows}
      bind:sort={logSort}
      bind:widths={logWidths}
      bind:hiddenColumns={logHidden}
      resizable
      columnsMenu
      virtual
      height={360}
      rowHeight={44}
      density="compact"
      caption="Every note on the desk"
    >
      <svelte:fragment slot="cell" let:column let:value let:row>
        {#if column.key === 'name'}
          <InlineEdit
            {value}
            label="Name"
            editLabel="Rename"
            required
            on:save={(event) => rename(row, event.detail.value)}
          />
        {:else if column.key === 'words'}
          <span class="tabular-nums">{value.toLocaleString('en')}</span>
        {:else}
          {value}
        {/if}
      </svelte:fragment>
    </Table>
  </div>
</section>

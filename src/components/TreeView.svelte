<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A tree of folders and leaves, for notes, files or anything nested. Nodes are
   * data: `{ id, label, children?, icon?, meta?, disabled? }`. A node with a
   * `children` array is a branch, even when the array is empty.
   *
   * `expanded` (an array of ids) and `selected` (one id) are bindable. The tree
   * has one tab stop; the WAI-ARIA tree keys move inside it: Up/Down walk the
   * visible rows, Right opens a branch or steps into it, Left closes it or steps
   * to the parent, Home/End jump, Enter or Space select, `*` opens every sibling,
   * and typing a letter jumps to the next row that starts with it.
   *
   * The `label` slot receives `node`, `depth`, `expanded` and `selected` for a
   * row that needs more than text.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { collapse } from '../motion.js';
  import { logicalKey } from '../floating.js';

  export let items = [];
  export let expanded = [];
  export let selected = null;
  export let label = '';
  export let indent = 16;
  export let guides = true;
  export let density = 'comfortable';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = `ui-tree-${++counter}`;
  let root;
  let focusedId = null;
  let typed = '';
  let typedTimer = null;

  $: open = new Set(expanded);

  // The tree is drawn flat with aria-level, so one roving tab stop covers every depth.
  $: rows = (() => {
    const out = [];
    const walk = (nodes, depth, parent) => {
      nodes.forEach((node, index) => {
        const branch = Array.isArray(node.children);
        out.push({ node, depth, parent, branch, posinset: index + 1, setsize: nodes.length });
        if (branch && open.has(node.id)) walk(node.children, depth + 1, node);
      });
    };
    walk(items, 1, null);
    return out;
  })();

  $: if (rows.length && !rows.some((row) => row.node.id === focusedId)) {
    focusedId = rows.find((row) => row.node.id === selected)?.node.id ?? rows[0].node.id;
  }

  $: rowHeight = density === 'compact' ? 'min-h-7' : 'min-h-8';

  function toggle(row, force) {
    if (!row.branch || row.node.disabled) return;
    const isOpen = open.has(row.node.id);
    const next = force ?? !isOpen;
    if (next === isOpen) return;
    expanded = next ? [...expanded, row.node.id] : expanded.filter((id) => id !== row.node.id);
    dispatch('toggle', { node: row.node, expanded: next });
  }

  function choose(row) {
    if (row.node.disabled) return;
    selected = row.node.id;
    focusedId = row.node.id;
    dispatch('select', row.node);
  }

  async function focusRow(id) {
    focusedId = id;
    await tick();
    [...(root?.querySelectorAll('[data-tree-id]') || [])].find((row) => row.dataset.treeId === String(id))?.focus();
  }

  function onKeydown(event, row, index) {
    const key = logicalKey(event);
    let handled = true;
    if (key === 'ArrowDown') {
      if (rows[index + 1]) void focusRow(rows[index + 1].node.id);
    } else if (key === 'ArrowUp') {
      if (rows[index - 1]) void focusRow(rows[index - 1].node.id);
    } else if (key === 'ArrowRight') {
      if (row.branch && !open.has(row.node.id)) toggle(row, true);
      else if (row.branch && rows[index + 1]?.parent === row.node) void focusRow(rows[index + 1].node.id);
    } else if (key === 'ArrowLeft') {
      if (row.branch && open.has(row.node.id)) toggle(row, false);
      else if (row.parent) void focusRow(row.parent.id);
    } else if (key === 'Home') {
      void focusRow(rows[0].node.id);
    } else if (key === 'End') {
      void focusRow(rows[rows.length - 1].node.id);
    } else if (key === 'Enter' || key === ' ') {
      choose(row);
      if (row.branch && key === 'Enter') toggle(row);
    } else if (key === '*') {
      // Through toggle(), so disabled branches stay shut and each one reports it.
      for (const other of rows.filter((candidate) => candidate.parent === row.parent && candidate.branch)) {
        toggle(other, true);
      }
    } else if (key.length === 1 && /\S/.test(key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      typeahead(key, index);
    } else {
      handled = false;
    }
    if (handled) event.preventDefault();
  }

  // A run of letters typed quickly is one search, the way a file manager reads it.
  function typeahead(key, index) {
    clearTimeout(typedTimer);
    typed += key.toLowerCase();
    typedTimer = setTimeout(() => (typed = ''), 600);
    const start = typed.length === 1 ? index + 1 : index;
    for (let step = 0; step < rows.length; step += 1) {
      const row = rows[(start + step) % rows.length];
      if (String(row.node.label).toLowerCase().startsWith(typed)) {
        void focusRow(row.node.id);
        return;
      }
    }
  }
</script>

<ul bind:this={root} role="tree" aria-label={label || undefined} class="select-none text-sm {className}">
  {#each rows as row, index (row.node.id)}
    {@const isOpen = row.branch && open.has(row.node.id)}
    {@const isSelected = selected === row.node.id}
    <li
      in:collapse
      out:collapse
      role="treeitem"
      id="{uid}-{row.node.id}"
      data-tree-id={row.node.id}
      aria-level={row.depth}
      aria-posinset={row.posinset}
      aria-setsize={row.setsize}
      aria-expanded={row.branch ? (isOpen ? 'true' : 'false') : undefined}
      aria-selected={isSelected ? 'true' : 'false'}
      aria-disabled={row.node.disabled ? 'true' : undefined}
      tabindex={focusedId === row.node.id ? 0 : -1}
      class="group relative flex {rowHeight} cursor-pointer items-center gap-1.5 rounded-ui pe-2 outline-none transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] {isSelected
        ? 'bg-surface-2 text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
        : 'text-ink-soft hover:bg-surface hover:text-ink'} {row.node.disabled ? 'cursor-not-allowed opacity-40' : ''}"
      style="padding-inline-start: {(row.depth - 1) * indent + 4}px"
      on:click={() => {
        choose(row);
        toggle(row);
      }}
      on:keydown={(event) => onKeydown(event, row, index)}
      on:focus={() => (focusedId = row.node.id)}
    >
      {#if guides}
        {#each Array(row.depth - 1) as _, level}
          <span
            class="pointer-events-none absolute inset-y-0 w-px bg-line"
            style="inset-inline-start: {level * indent + 11}px"
            aria-hidden="true"
          ></span>
        {/each}
      {/if}
      <span class="inline-flex h-4 w-4 shrink-0 items-center justify-center text-ink-soft" aria-hidden="true">
        {#if row.branch}
          <svg
            class="h-3.5 w-3.5 transition-transform duration-fast {isOpen ? 'rotate-90' : 'rtl:-scale-x-100'}"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        {/if}
      </span>
      {#if row.node.icon}
        <svelte:component
          this={row.node.icon}
          size={15}
          strokeWidth="1.7"
          class="shrink-0 {isSelected ? 'text-ink' : 'text-ink-muted'}"
          aria-hidden="true"
        />
      {/if}
      <span class="min-w-0 flex-1 truncate {isSelected ? 'font-bold' : ''}" dir="auto">
        <slot node={row.node} depth={row.depth} expanded={isOpen} selected={isSelected}>{row.node.label}</slot>
      </span>
      {#if row.node.meta !== undefined && row.node.meta !== ''}
        <span class="shrink-0 text-whisper tabular-nums text-ink-faint">{row.node.meta}</span>
      {/if}
    </li>
  {/each}
</ul>

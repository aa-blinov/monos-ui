<script>
  import { ContextMenu, SplitPane, TreeView } from '../../src/index.js';
  import { noteMenu, noteTree } from '../demo-data.js';

  let sidebar = 28;
  let stacked = false;
  let terminal = 70;
  let expanded = ['work', 'work/monos'];
  let selected = 'work/monos/roadmap';
  let menuFor = null;
  let log = ['$ monos sync', 'Already up to date.'];

  const find = (nodes, id) => {
    for (const node of nodes) {
      if (node.id === id) return node;
      const inner = node.children && find(node.children, id);
      if (inner) return inner;
    }
    return null;
  };

  $: note = find(noteTree, selected);

  function onOpen(event) {
    const row = event.detail.target?.closest?.('[data-tree-id]');
    menuFor = row ? find(noteTree, row.dataset.treeId) : null;
    if (menuFor) selected = menuFor.id;
  }

  function onAction(event) {
    if (!menuFor) return;
    log = [...log.slice(-6), `$ monos ${event.detail.value} "${menuFor.label}"`];
  }
</script>

<section id="workspace" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Workspace</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    Split panes, a tree and a context menu put together. Drag a handle or focus it and use the arrows; Enter folds the
    sidebar away, a double click puts it back where it started. Right-click or long-press a row in the tree. On a narrow
    screen the panes stack.
  </p>
  <div class="mt-4 h-[26rem] overflow-hidden max-sm:h-[34rem] rounded-ui border border-line bg-canvas">
    <SplitPane
      bind:size={sidebar}
      min={15}
      max={50}
      collapsible
      stackBelow={560}
      bind:stacked
      label="Sidebar"
      class="h-full"
    >
      <div slot="start" class="h-full bg-surface p-2">
        <p class="px-2 pb-2 pt-1 text-whisper uppercase tracking-widest text-ink-faint">Notes</p>
        <ContextMenu items={noteMenu} label="Note actions" on:open={onOpen} on:select={onAction}>
          <TreeView items={noteTree} bind:expanded bind:selected label="Notes" density="compact" />
        </ContextMenu>
      </div>
      <SplitPane
        slot="end"
        orientation="vertical"
        bind:size={terminal}
        min={30}
        max={90}
        label="Terminal"
        class="h-full"
      >
        <article slot="start" class="h-full p-6">
          <p class="text-whisper uppercase tracking-widest text-ink-faint">{note?.id ?? ''}</p>
          <h3 class="mt-1 text-xl font-bold tracking-tight">{note?.label?.replace(/\.md$/, '') ?? 'Nothing open'}</h3>
          <p class="mt-3 max-w-prose text-sm leading-relaxed text-ink-soft">
            The sidebar is {sidebar === 0 ? 'folded away' : `${Math.round(sidebar)}% ${stacked ? 'tall' : 'wide'}`} and the
            editor takes
            {Math.round(terminal)}% of the height. Both numbers are bound, so a host can keep them between visits.
          </p>
        </article>
        <div slot="end" class="h-full bg-surface px-4 py-3 font-mono text-xs leading-relaxed text-ink-soft">
          {#each log as line}
            <p>{line}</p>
          {/each}
        </div>
      </SplitPane>
    </SplitPane>
  </div>
</section>

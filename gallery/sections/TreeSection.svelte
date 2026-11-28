<script>
  import { TreeView } from '../../src/index.js';
  import { noteTree } from '../demo-data.js';

  let expanded = ['work', 'work/monos'];
  let selected = 'work/monos/roadmap';
  let compactExpanded = ['home', 'home/recipes'];
  let compactSelected = null;

  const find = (nodes, id) => {
    for (const node of nodes) {
      if (node.id === id) return node;
      const inner = node.children && find(node.children, id);
      if (inner) return inner;
    }
    return null;
  };

  $: current = find(noteTree, selected);
</script>

<section id="tree" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Tree</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    One tab stop for the whole tree. Arrows walk and open it, <span class="text-ink">*</span> opens every sibling, and typing
    a name jumps to it.
  </p>
  <div class="mt-4 grid gap-6 md:grid-cols-2">
    <div class="rounded-ui border border-line p-2">
      <TreeView items={noteTree} bind:expanded bind:selected label="Notes" />
    </div>
    <div class="space-y-4">
      <div class="rounded-ui border border-line p-2">
        <TreeView
          items={noteTree}
          bind:expanded={compactExpanded}
          bind:selected={compactSelected}
          label="Compact notes"
          density="compact"
          guides={false}
        />
      </div>
      <dl class="grid grid-cols-[6rem_1fr] gap-y-1 text-xs">
        <dt class="uppercase tracking-widest text-ink-faint">Selected</dt>
        <dd class="text-ink-soft">{current?.label ?? 'nothing'}</dd>
        <dt class="uppercase tracking-widest text-ink-faint">Open</dt>
        <dd class="text-ink-soft">{expanded.join(', ') || 'nothing'}</dd>
      </dl>
    </div>
  </div>
</section>

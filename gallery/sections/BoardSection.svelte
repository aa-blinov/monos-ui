<script>
  import { Badge, KanbanBoard, SortableList } from '../../src/index.js';

  let pinned = [
    { id: 'roadmap', label: 'Roadmap', meta: 'Work' },
    { id: 'groceries', label: 'Groceries', meta: 'Home' },
    { id: 'reading', label: 'Reading list', meta: 'Home' },
    { id: 'standup', label: 'Standup notes', meta: 'Work' },
    { id: 'recipes', label: 'Recipes', meta: 'Home' },
  ];

  let columns = [
    {
      id: 'inbox',
      title: 'Inbox',
      items: [
        { id: 'sync', title: 'Sync conflict on Roadmap', tag: 'Conflict', tone: 'danger' },
        { id: 'export', title: 'Export notes as Markdown', tag: 'Idea', tone: 'neutral' },
        { id: 'tags', title: 'Merge duplicate tags', tag: 'Cleanup', tone: 'neutral' },
      ],
    },
    {
      id: 'doing',
      title: 'In progress',
      items: [{ id: 'search', title: 'Full-text search', tag: 'Agent', tone: 'accent' }],
    },
    {
      id: 'done',
      title: 'Done',
      items: [{ id: 'themes', title: 'Six themes in light and dark', tag: 'Shipped', tone: 'success' }],
    },
  ];

  let lastMove = '';

  function onBoardChange(event) {
    const { item, from, to } = event.detail;
    lastMove = `${item.title}: ${from.column} ${from.index + 1} to ${to.column} ${to.index + 1}`;
  }
</script>

<section id="board" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Ordering and board</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    Drag by the grip or the card, or use the keyboard: <span class="text-ink">Space</span> picks up, the arrows move,
    <span class="text-ink">Space</span> drops and <span class="text-ink">Escape</span> puts it back.
  </p>
  <div class="mt-4 grid gap-8">
    <div class="max-w-sm">
      <p class="mb-2 text-whisper font-bold uppercase tracking-widest text-ink-faint">Pinned notes</p>
      <SortableList bind:items={pinned} label="Pinned notes">
        <div slot="item" let:item class="flex items-center justify-between gap-2">
          <span class="truncate" dir="auto">{item.label}</span>
          <Badge>{item.meta}</Badge>
        </div>
      </SortableList>
    </div>
    <div class="min-w-0">
      <p class="mb-2 text-whisper font-bold uppercase tracking-widest text-ink-faint">Notes board</p>
      <KanbanBoard bind:columns label="Notes board" on:change={onBoardChange}>
        <div slot="card" let:item class="space-y-2">
          <p class="font-bold leading-snug">{item.title}</p>
          <Badge tone={item.tone} dot>{item.tag}</Badge>
        </div>
      </KanbanBoard>
      <p class="mt-2 text-xs text-ink-soft">{lastMove || 'Move a card to see the change event.'}</p>
    </div>
  </div>
</section>

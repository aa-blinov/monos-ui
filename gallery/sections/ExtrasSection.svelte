<script>
  import { locale } from '../locale.js';
  import { Archive, FilePlus, Pencil, Pin, Share2, Tag } from 'lucide-svelte';
  import {
    Button,
    Carousel,
    ColorPicker,
    LiveRegion,
    NumberField,
    PinInput,
    Rating,
    Stat,
    Timeline,
    VirtualList,
    VisuallyHidden,
  } from '../../src/index.js';

  const stats = [
    {
      label: 'Notes written',
      value: '128',
      delta: 12,
      deltaLabel: 'vs last week',
      spark: [4, 6, 5, 9, 7, 11, 14],
    },
    {
      label: 'Words',
      value: '9,420',
      delta: 4,
      deltaLabel: 'vs last week',
      spark: [900, 1200, 1100, 1500, 1300, 1700, 1720],
    },
    {
      label: 'Open tasks',
      value: '7',
      delta: -3,
      deltaUnit: '',
      deltaLabel: 'since Monday',
      positive: 'down',
      spark: [12, 11, 11, 9, 10, 8, 7],
    },
    { label: 'Time writing', value: '4.2', unit: 'h', delta: 0, deltaLabel: 'same as last week' },
  ];

  const history = [
    {
      id: 'e5',
      title: 'Shared with Mira',
      description: 'Can comment. The link expires in seven days.',
      time: '14:02',
      datetime: '2026-11-28T14:02',
      tone: 'accent',
      icon: Share2,
    },
    {
      id: 'e4',
      title: 'Tagged',
      description: 'garden, spring',
      time: '11:40',
      datetime: '2026-11-28T11:40',
      icon: Tag,
    },
    {
      id: 'e3',
      title: 'Edited',
      description: 'Rewrote the watering schedule and moved tomatoes to the south bed.',
      time: 'Yesterday',
      datetime: '2026-11-27T18:15',
      tone: 'success',
      icon: Pencil,
    },
    {
      id: 'e2',
      title: 'Restored from the archive',
      time: 'Tue',
      datetime: '2026-11-24T09:30',
      tone: 'warning',
      icon: Archive,
    },
    { id: 'e1', title: 'Created', time: 'Nov 2', datetime: '2026-11-02T08:05', icon: FilePlus },
  ];

  let code = '';
  let codeError = '';
  let unlocked = false;

  function onCode(event) {
    unlocked = event.detail === '246810';
    codeError = unlocked ? '' : 'That code does not open this notebook';
  }

  $: if (code.length < 6 && codeError) codeError = '';

  let tint = 'var(--ui-accent)';
  const swatches = [
    { value: 'var(--ui-accent)', label: 'Accent' },
    { value: 'var(--ui-info)', label: 'Info' },
    { value: 'var(--ui-success)', label: 'Moss' },
    { value: 'var(--ui-warning)', label: 'Amber' },
    { value: 'var(--ui-danger)', label: 'Brick' },
    { value: '#8a7f72', label: 'Clay' },
    { value: '#5f6b7a', label: 'Slate' },
  ];

  let usefulness = 4;
  const templates = [
    { name: 'Weekly review', score: 4.6, uses: 212 },
    { name: 'Meeting notes', score: 4.1, uses: 540 },
    { name: 'Reading log', score: 3.4, uses: 87 },
  ];

  const pinned = [
    { title: 'Roadmap', excerpt: 'Q1: sync, offline drafts, the new editor.', folder: 'Work' },
    { title: 'Rye bread', excerpt: '500 g rye, 350 g water, 10 g salt, a long cold proof.', folder: 'Home' },
    { title: 'Standup notes', excerpt: 'Blocked on the export API; Mira takes the review.', folder: 'Work' },
    { title: 'Garden', excerpt: 'Tomatoes south, beans along the fence, mint in a pot.', folder: 'Home' },
    { title: 'Books to read', excerpt: 'The Overstory, Piranesi, A Pattern Language.', folder: 'Inbox' },
  ];
  let slide = 0;

  let saveCount = 0;
  let saveKey = 0;
  let saveMessage = '';

  function save() {
    saveCount += 1;
    saveKey += 1;
    saveMessage = 'Note saved';
  }

  const folders = ['Work', 'Home', 'Inbox', 'Reading', 'Garden'];
  const notes = Array.from({ length: 10000 }, (_, index) => ({
    id: index,
    title: `Note ${String(index + 1).padStart(5, '0')}`,
    folder: folders[index % folders.length],
    words: 80 + ((index * 37) % 1900),
  }));
  let list;
  let jumpTo = 4200;
</script>

<section id="extras" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">More parts</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    Metrics, history, codes, colour, ratings, a carousel, ten thousand rows, and the quiet parts that only a screen
    reader hears.
  </p>

  <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {#each stats as stat}
      <Stat {...stat} class="min-w-0" />
    {/each}
  </div>

  <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
    <div class="min-w-0">
      <p class="mb-3 text-xs uppercase tracking-widest text-ink-soft">History of Garden</p>
      <div class="rounded-ui border border-line bg-surface p-4">
        <Timeline items={history} label="History of Garden" />
      </div>
    </div>

    <div class="flex min-w-0 flex-col gap-8">
      <div>
        <PinInput
          label="Unlock the private notebook"
          bind:value={code}
          mask
          error={codeError}
          hint={unlocked ? 'Unlocked until you close the tab' : 'The demo code is 246810'}
          on:complete={onCode}
        />
        <LiveRegion message={unlocked ? 'Notebook unlocked' : ''} />
      </div>

      <div>
        <ColorPicker label="Note tint" {swatches} bind:value={tint} allowCustom />
        <div
          class="mt-3 rounded-ui border border-line p-3"
          style="background: color-mix(in srgb, {tint} 12%, var(--ui-surface))"
        >
          <p class="text-sm text-ink">Garden</p>
          <p class="mt-0.5 text-xs text-ink">The card on the board takes this tint.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <Rating label="How useful was this note?" bind:value={usefulness} clearable />
          <p class="mt-1 text-xs text-ink-faint">
            {usefulness ? `You gave it ${usefulness} of 5` : 'Not rated'}
          </p>
        </div>
        <div>
          <p class="mb-1.5 text-xs uppercase tracking-widest text-ink-soft">Templates</p>
          <ul class="flex flex-col gap-2">
            {#each templates as template}
              <li class="flex items-center justify-between gap-3">
                <span class="min-w-0 truncate text-sm text-ink" dir="auto">{template.name}</span>
                <Rating value={template.score} readonly allowHalf size="sm" class="shrink-0" />
              </li>
            {/each}
          </ul>
        </div>
      </div>
    </div>
  </div>

  <div class="mt-10 min-w-0">
    <p class="mb-3 text-xs uppercase tracking-widest text-ink-soft">Pinned notes</p>
    <Carousel
      items={pinned}
      bind:current={slide}
      label="Pinned notes"
      slideClass="w-full sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]"
      let:item
    >
      <article class="flex h-36 flex-col justify-between rounded-ui border border-line bg-surface p-4">
        <div class="min-w-0">
          <h3 class="flex items-center gap-2 text-sm font-bold text-ink">
            <Pin size={13} strokeWidth="1.7" class="shrink-0 text-ink-muted" aria-hidden="true" />
            <span class="truncate" dir="auto">{item.title}</span>
          </h3>
          <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{item.excerpt}</p>
        </div>
        <span class="text-whisper uppercase tracking-widest text-ink-faint">{item.folder}</span>
      </article>
    </Carousel>
  </div>

  <div class="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
    <div class="min-w-0">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3">
        <p class="text-xs uppercase tracking-widest text-ink-soft">All notes, 10,000 rows</p>
        <div class="flex items-end gap-2">
          <NumberField
            locale={$locale}
            variant="boxed"
            label="Go to note"
            bind:value={jumpTo}
            min={1}
            max={notes.length}
            size="sm"
            class="w-32"
            decrementLabel="Previous note"
            incrementLabel="Next note"
          />
          <Button
            variant="secondary"
            size="sm"
            class="touch:h-11"
            on:click={() => list.scrollToIndex((jumpTo ?? 1) - 1, 'center')}
          >
            Jump
          </Button>
        </div>
      </div>
      <div id="extras-notes" class="rounded-ui border border-line bg-surface">
        <VirtualList bind:this={list} items={notes} itemHeight={40} height={320} label="All notes" let:item>
          <div class="flex h-full items-center justify-between gap-3 border-b border-line px-3">
            <span class="min-w-0 truncate text-sm tabular-nums text-ink" dir="auto">{item.title}</span>
            <span class="flex shrink-0 items-center gap-3 text-whisper text-ink-faint">
              <span class="uppercase tracking-widest max-sm:hidden">{item.folder}</span>
              <span class="tabular-nums">{item.words} words</span>
            </span>
          </div>
        </VirtualList>
      </div>
    </div>

    <div class="flex min-w-0 flex-col gap-6">
      <div>
        <p class="mb-1.5 text-xs uppercase tracking-widest text-ink-soft">Live region</p>
        <p class="text-xs leading-relaxed text-ink-soft">
          Every save is spoken, even the same words twice in a row. Here the region is visible; in a product it is
          usually hidden.
        </p>
        <div class="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="secondary" class="touch:h-11" on:click={save}>Save note</Button>
          <span class="text-xs tabular-nums text-ink-faint">Saved {saveCount} times</span>
        </div>
        <LiveRegion message={saveMessage} key={saveKey} clearAfter={3000} visible class="mt-2 min-h-5" />
      </div>

      <div>
        <p class="mb-1.5 text-xs uppercase tracking-widest text-ink-soft">Visually hidden</p>
        <p class="text-xs leading-relaxed text-ink-soft">
          Tab into the box below: a skip link appears in the corner of the window. The pin count also carries hidden
          words, so it is read as more than a number.
        </p>
        <div class="mt-3 flex flex-wrap items-center gap-3 rounded-ui border border-dashed border-line p-3">
          <VisuallyHidden focusable href="#extras-notes">Skip to all notes</VisuallyHidden>
          <span class="inline-flex items-center gap-1.5 text-sm text-ink">
            <Pin size={14} strokeWidth="1.7" class="text-ink-muted" aria-hidden="true" />
            {pinned.length}<VisuallyHidden>pinned notes</VisuallyHidden>
          </span>
          <span class="text-xs text-ink-faint">Slide {slide + 1} of {pinned.length} is showing above.</span>
        </div>
      </div>
    </div>
  </div>
</section>

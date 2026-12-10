<script>
  import { locale } from '../locale.js';
  import { DescriptionList, List, Meter, RelativeTime } from '../../src/index.js';

  const listItems = [
    { id: 'overview', label: 'Overview', description: 'The whole desk', meta: '12' },
    { id: 'members', label: 'Members', meta: '3' },
    { id: 'archive', label: 'Archive', href: '#empty', meta: '24' },
  ];

  // Fixed offsets from the moment the page opened, so the words read naturally.
  const opened = Date.now();
  const edits = [
    { id: 'garden', title: 'Garden', at: opened - 40 * 1000 },
    { id: 'reading', title: 'Reading list', at: opened - 18 * 60 * 1000 },
    { id: 'trip', title: 'Trip to Porto', at: opened - 26 * 60 * 60 * 1000 },
    { id: 'taxes', title: 'Taxes 2025', at: opened - 9 * 24 * 60 * 60 * 1000 },
  ];

  const descriptionItems = [
    { term: 'Owner', description: 'Ada Lovelace' },
    { term: 'Status', description: 'Active' },
    { term: 'Location', description: 'Work / Today' },
  ];
</script>

<section id="data" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Data</h2>
  <p class="mt-1 text-xs text-ink-soft">
    A list for rows and a definition list for facts. Both use the same hairline and the same measure.
  </p>
  <div class="mt-4 grid gap-8 md:grid-cols-2">
    <div>
      <h3 class="text-sm font-bold">List</h3>
      <List items={listItems} class="mt-3" />
    </div>
    <div>
      <h3 class="text-sm font-bold">Description</h3>
      <DescriptionList items={descriptionItems} layout="inline" class="mt-3" />
    </div>
  </div>
  <div class="mt-8 grid gap-8 md:grid-cols-2">
    <div>
      <h3 class="text-sm font-bold">Meter</h3>
      <p class="mt-1 text-xs text-ink-soft">
        A measure within a known range. The colour follows the low, high and best bands, not the number alone.
      </p>
      <div class="mt-3 space-y-4">
        <Meter
          label="Storage used"
          value={3.1}
          max={5}
          low={3}
          high={4.5}
          optimum={0}
          valueText={(v, t) => `${v} of ${t} GB`}
        />
        <Meter
          label="Sync quota"
          value={4.7}
          max={5}
          low={3}
          high={4.5}
          optimum={0}
          valueText={(v, t) => `${v} of ${t} GB`}
        />
        <Meter
          label="Reading goal"
          value={18}
          max={24}
          low={8}
          high={16}
          optimum={24}
          valueText={(v, t) => `${v} of ${t} books`}
        />
      </div>
    </div>
    <div>
      <h3 class="text-sm font-bold">Relative time</h3>
      <p class="mt-1 text-xs text-ink-soft">
        Words that keep themselves current; the exact date is in the title and the datetime attribute.
      </p>
      <ul class="mt-3 divide-y divide-line">
        {#each edits as edit (edit.id)}
          <li class="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span class="truncate text-ink" dir="auto">{edit.title}</span>
            <RelativeTime date={edit.at} locale={$locale} class="shrink-0 text-xs text-ink-soft" />
          </li>
        {/each}
      </ul>
    </div>
  </div>
</section>

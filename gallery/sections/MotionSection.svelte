<script>
  import { Button, SegmentedControl, Tabs } from '../../src/index.js';
  import { collapse, listFlip, pop, rise } from '../../src/index.js';

  // The three curves, drawn from the same control points as tokens.css.
  const curves = [
    {
      name: 'Enter',
      token: '--ui-ease-out',
      points: [0.16, 1, 0.3, 1],
      note: 'Starts fast, lands softly. Everything that arrives.',
    },
    {
      name: 'Exit',
      token: '--ui-ease-in',
      points: [0.4, 0, 1, 1],
      note: 'Accelerates away. Quicker than the entrance.',
    },
    {
      name: 'Move',
      token: '--ui-ease-in-out',
      points: [0.65, 0, 0.35, 1],
      note: 'Eases at both ends. A marker gliding between places.',
    },
  ];
  const durations = [
    ['--ui-duration-fast', '150ms', 'hover, press, colour'],
    ['--ui-duration-base', '200ms', 'dialogs, disclosures, markers'],
    ['--ui-duration-exit', '110ms', 'anything leaving'],
  ];

  let shown = true;
  let panel = true;
  let view = 'board';
  let tab = 'notes';
  let items = [
    { id: 1, label: 'Roadmap' },
    { id: 2, label: 'Standup notes' },
    { id: 3, label: 'Rye bread' },
  ];
  let next = 4;
  const names = ['Garden', 'Tokens', 'Release', 'Inbox zero', 'Reading list'];

  function replay() {
    shown = false;
    setTimeout(() => (shown = true), 160);
  }

  function addItem() {
    items = [{ id: next, label: names[next % names.length] }, ...items].slice(0, 6);
    next += 1;
  }

  function path([x1, y1, x2, y2]) {
    return `M 0 100 C ${x1 * 100} ${100 - y1 * 100}, ${x2 * 100} ${100 - y2 * 100}, 100 0`;
  }
</script>

<section id="motion" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Motion</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    One quiet language: three curves, three durations. Overlays grow from what opened them, dialogs lift and settle,
    markers glide, lists make room. With reduced motion turned on in the system, every state still changes and nothing
    travels.
  </p>

  <div class="mt-4 grid gap-4 sm:grid-cols-3">
    {#each curves as curve}
      <figure class="rounded-ui border border-line p-4">
        <svg viewBox="-8 -8 116 116" class="h-24 w-24" aria-hidden="true">
          <path d="M0 100 L100 0" class="stroke-line" stroke-width="1" stroke-dasharray="3 3" fill="none" />
          <path d={path(curve.points)} class="stroke-ink" stroke-width="2.5" fill="none" stroke-linecap="round" />
        </svg>
        <figcaption class="mt-3">
          <p class="text-sm font-bold">{curve.name}</p>
          <p class="text-whisper uppercase tracking-widest text-ink-faint">{curve.token}</p>
          <p class="mt-1 text-xs leading-relaxed text-ink-soft">{curve.note}</p>
        </figcaption>
      </figure>
    {/each}
  </div>

  <dl class="mt-4 grid gap-2 text-xs sm:grid-cols-3">
    {#each durations as [token, value, use]}
      <div class="flex items-baseline gap-2">
        <dt class="font-bold tabular-nums">{value}</dt>
        <dd class="text-ink-soft"><span class="text-ink-faint">{token}</span> {use}</dd>
      </div>
    {/each}
  </dl>

  <div class="mt-6 grid gap-6 lg:grid-cols-2">
    <div class="rounded-ui border border-line p-4">
      <div class="flex items-center justify-between gap-3">
        <p class="text-whisper uppercase tracking-widest text-ink-faint">Arrive</p>
        <Button variant="secondary" size="sm" on:click={replay}>Replay</Button>
      </div>
      <div class="mt-3 grid h-32 grid-cols-2 gap-3">
        {#if shown}
          <div in:pop={{ side: 'bottom' }} class="rounded-ui border border-line bg-canvas p-3 shadow-overlay">
            <p class="text-xs font-bold">Pop</p>
            <p class="mt-1 text-xs text-ink-soft">Menus, popovers, lists</p>
          </div>
          <div in:rise class="rounded-ui border border-line bg-canvas p-3 shadow-overlay">
            <p class="text-xs font-bold">Rise</p>
            <p class="mt-1 text-xs text-ink-soft">Dialogs, the palette</p>
          </div>
        {/if}
      </div>
    </div>

    <div class="rounded-ui border border-line p-4">
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Glide</p>
      <div class="mt-3 space-y-4">
        <Tabs
          items={[
            { id: 'notes', label: 'Notes' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'files', label: 'Files' },
          ]}
          bind:value={tab}
          label="Glide demo"
        />
        <SegmentedControl
          label="View"
          bind:value={view}
          options={[
            { value: 'board', label: 'Board' },
            { value: 'list', label: 'List' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>
    </div>

    <div class="rounded-ui border border-line p-4">
      <div class="flex items-center justify-between gap-3">
        <p class="text-whisper uppercase tracking-widest text-ink-faint">Make room</p>
        <Button variant="secondary" size="sm" on:click={addItem}>Add a note</Button>
      </div>
      <ul class="mt-3 space-y-1.5">
        {#each items as item (item.id)}
          <li
            animate:listFlip
            in:pop={{ side: 'bottom' }}
            out:pop={{ side: 'bottom' }}
            class="flex items-center justify-between rounded-ui border border-line px-3 py-2 text-xs"
          >
            {item.label}
            <button
              type="button"
              class="text-ink-faint transition-colors duration-fast hover:text-ink"
              on:click={() => (items = items.filter((other) => other.id !== item.id))}>Remove</button
            >
          </li>
        {/each}
      </ul>
    </div>

    <div class="rounded-ui border border-line p-4">
      <div class="flex items-center justify-between gap-3">
        <p class="text-whisper uppercase tracking-widest text-ink-faint">Unfold</p>
        <Button variant="secondary" size="sm" on:click={() => (panel = !panel)}>{panel ? 'Fold' : 'Unfold'}</Button>
      </div>
      {#if panel}
        <div in:collapse out:collapse class="mt-3 rounded-ui bg-surface p-3 text-xs leading-relaxed text-ink">
          A panel opens to its own height and closes a little faster than it opened. The accordion and the tree use the
          same motion.
        </div>
      {/if}
    </div>
  </div>
</section>

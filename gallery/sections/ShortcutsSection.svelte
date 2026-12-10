<script>
  import { onDestroy, tick } from 'svelte';
  import { Button, Kbd, Menubar, SearchField, ShortcutsDialog, createShortcuts, shortcuts } from '../../src/index.js';

  const registry = createShortcuts();
  const recent = ['Roadmap', 'Standup notes', 'Rye bread'];
  const formats = ['Markdown', 'PDF', 'HTML'];

  let helpOpen = false;
  let sidebar = true;
  let zoom = 100;
  let notes = [...recent];
  let undone = [];
  let created = 0;
  let query = '';
  let findEl = null;
  let lastAction = 'Nothing yet';

  // Each shortcut is declared once: the registry runs it and the menu bar and the help read it back.
  const defs = [
    { id: 'new-note', keys: 'mod+alt+n', label: 'New note', group: 'File' },
    { id: 'undo', keys: 'mod+z', label: 'Undo', group: 'Edit' },
    { id: 'redo', keys: ['mod+shift+z', 'mod+y'], label: 'Redo', group: 'Edit' },
    { id: 'find', keys: 'mod+f', label: 'Find', group: 'Edit' },
    { id: 'toggle-sidebar', keys: 'mod+\\', label: 'Toggle sidebar', group: 'View' },
    { id: 'zoom-in', keys: 'mod+=', label: 'Zoom in', group: 'View' },
    { id: 'zoom-out', keys: 'mod+-', label: 'Zoom out', group: 'View' },
    { id: 'zoom-reset', keys: 'mod+0', label: 'Actual size', group: 'View' },
    { id: 'help', keys: '?', label: 'Show keyboard shortcuts', group: 'Help' },
  ];

  for (const def of defs) {
    registry.register({
      ...def,
      // The dialog sits inside the section, so its keys would otherwise reach the notes behind it.
      when: def.id === 'help' ? undefined : () => !helpOpen,
      run: () => perform(def.id),
    });
  }
  onDestroy(() => defs.forEach((def) => registry.unregister(def.id)));

  const keyOf = (id) => {
    const keys = defs.find((def) => def.id === id)?.keys;
    return Array.isArray(keys) ? keys[0] : keys;
  };

  $: menus = [
    {
      label: 'File',
      items: [
        { value: 'new-note', label: 'New note', shortcut: keyOf('new-note') },
        { value: 'new-folder', label: 'New folder' },
        { separator: true },
        {
          value: 'recent',
          label: 'Open recent',
          items: recent.map((name) => ({ value: `open:${name}`, label: name })),
        },
        {
          value: 'export',
          label: 'Export',
          items: formats.map((format) => ({ value: `export:${format}`, label: format })),
        },
      ],
    },
    {
      label: 'Edit',
      items: [
        { value: 'undo', label: 'Undo', shortcut: keyOf('undo'), disabled: !created },
        { value: 'redo', label: 'Redo', shortcut: keyOf('redo'), disabled: !undone.length },
        { separator: true },
        { value: 'find', label: 'Find', shortcut: keyOf('find') },
      ],
    },
    {
      label: 'View',
      items: [
        { value: 'toggle-sidebar', label: 'Toggle sidebar', shortcut: keyOf('toggle-sidebar'), checked: sidebar },
        {
          value: 'zoom',
          label: 'Zoom',
          items: [
            { value: 'zoom-in', label: 'Zoom in', shortcut: keyOf('zoom-in') },
            { value: 'zoom-out', label: 'Zoom out', shortcut: keyOf('zoom-out') },
            { value: 'zoom-reset', label: 'Actual size', shortcut: keyOf('zoom-reset') },
          ],
        },
      ],
    },
  ];

  $: shown = notes.filter((note) => note.toLowerCase().includes(query.trim().toLowerCase()));

  async function perform(id) {
    if (id === 'new-note') {
      const name = `Untitled ${notes.length - recent.length + 1}`;
      notes = [...notes, name];
      created += 1;
      undone = [];
      lastAction = `Created ${name}`;
    } else if (id === 'new-folder') {
      lastAction = 'Created a folder';
    } else if (id.startsWith('open:')) {
      lastAction = `Opened ${id.slice(5)}`;
    } else if (id.startsWith('export:')) {
      lastAction = `Exported as ${id.slice(7)}`;
    } else if (id === 'undo' && created) {
      undone = [...undone, notes[notes.length - 1]];
      notes = notes.slice(0, -1);
      created -= 1;
      lastAction = `Undid ${undone[undone.length - 1]}`;
    } else if (id === 'redo' && undone.length) {
      const name = undone[undone.length - 1];
      undone = undone.slice(0, -1);
      notes = [...notes, name];
      created += 1;
      lastAction = `Redid ${name}`;
    } else if (id === 'find') {
      sidebar = true;
      await tick();
      findEl?.focus();
      lastAction = 'Find';
    } else if (id === 'toggle-sidebar') {
      sidebar = !sidebar;
      lastAction = sidebar ? 'Showed the sidebar' : 'Hid the sidebar';
    } else if (id === 'zoom-in' || id === 'zoom-out' || id === 'zoom-reset') {
      zoom = id === 'zoom-reset' ? 100 : Math.min(150, Math.max(70, zoom + (id === 'zoom-in' ? 10 : -10)));
      lastAction = `Zoom ${zoom}%`;
    } else if (id === 'help') {
      helpOpen = !helpOpen;
    }
  }
</script>

<section id="menubar" class="mt-12 scroll-mt-20" use:shortcuts={registry}>
  <h2 class="text-lg font-bold tracking-tight">Menu bar and shortcuts</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    One registry declares the shortcuts: the menu bar draws them, the keys run them while focus is inside this section,
    and <Kbd>?</Kbd> lists them. Press <Kbd>F10</Kbd> to reach the bar, then walk it with the arrows.
  </p>

  <div class="mt-5 flex flex-wrap items-center gap-4">
    <Button variant="secondary" on:click={() => (helpOpen = true)}>
      Keyboard shortcuts
      <span class="ms-1 inline-flex"><Kbd>?</Kbd></span>
    </Button>
    <span class="text-xs text-ink-faint">Last: <span class="text-ink-soft">{lastAction}</span></span>
  </div>

  <div class="mt-4 overflow-hidden rounded-ui border border-line bg-canvas shadow-rest">
    <div class="flex items-center gap-2 border-b border-line px-1.5 py-1">
      <Menubar {menus} label="Notes" on:select={(event) => perform(event.detail.value)} />
      <span class="ms-auto pe-2 text-whisper uppercase tracking-widest text-ink-faint">{zoom}%</span>
    </div>
    <div class="flex min-h-56 max-sm:flex-col">
      {#if sidebar}
        <div class="w-52 shrink-0 border-r border-line p-2 max-sm:w-full max-sm:border-b max-sm:border-e-0">
          <SearchField bind:value={query} bind:inputEl={findEl} size="sm" label="Find a note" placeholder="Find" />
          <ul class="mt-2 space-y-0.5">
            {#each shown as note (note)}
              <li class="truncate rounded-ui px-2 py-1 text-sm text-ink-soft" dir="auto">{note}</li>
            {/each}
          </ul>
        </div>
      {/if}
      <!-- Shortcuts listen inside the section, so the note itself has to be able to hold focus. -->
      <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
      <article tabindex="0" aria-label="Note" class="min-w-0 flex-1 p-4" style="font-size: {zoom}%">
        <h3 class="font-bold tracking-tight">{notes[notes.length - 1] || 'No notes'}</h3>
        <p class="mt-2 text-ink-soft">
          Click here and try <Kbd>Ctrl</Kbd>/<Kbd>⌘</Kbd> with <Kbd>\</Kbd>, <Kbd>=</Kbd> or <Kbd>Z</Kbd>.
        </p>
      </article>
    </div>
  </div>

  <ShortcutsDialog bind:open={helpOpen} shortcuts={registry} hotkey="" />
</section>

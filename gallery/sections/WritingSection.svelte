<script>
  import { InlineEdit, Kbd, MentionTextarea } from '../../src/index.js';

  let titles = ['Roadmap.md', 'Standup notes', 'Rye bread'];
  let folder = 'Garden';
  let body = 'Plan the beds with @Mira, then link [[Roadmap]] and tag it #garden.';
  let lastMention = '';

  const notes = [
    { value: 'Roadmap', label: 'Roadmap', description: 'Work' },
    { value: 'Standup notes', label: 'Standup notes', description: 'Work' },
    { value: 'Rye bread', label: 'Rye bread', description: 'Kitchen' },
    { value: 'Garden plan', label: 'Garden plan', description: 'Home' },
    { value: 'Reading list', label: 'Reading list', description: 'Home' },
  ];
  const tags = ['garden', 'work', 'kitchen', 'reading', 'someday', 'urgent'].map((tag) => ({
    value: tag,
    label: tag,
  }));
  const people = [
    { value: 'Mira', label: 'Mira', description: 'Design' },
    { value: 'Theo', label: 'Theo', description: 'Engineering' },
    { value: 'Ines', label: 'Ines', description: 'Research' },
    { value: 'Kofi', label: 'Kofi', description: 'Writing' },
  ];

  // People come back after a short wait, the way a directory lookup would, so the loading row shows.
  function suggest(kind, query) {
    if (kind === 'link') return notes;
    if (kind === 'tag') return tags;
    return new Promise((resolve) => {
      setTimeout(
        () => resolve(people.filter((person) => person.label.toLowerCase().includes(query.toLowerCase()))),
        300,
      );
    });
  }

  const validateFolder = (text) => (text.includes('/') ? 'A folder name cannot hold a slash' : '');
</script>

<section id="writing" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Editing in place and mentions</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    A title turns into a field where it stands: click it or press <Kbd>F2</Kbd>, then <Kbd>{'↵'}</Kbd> to save or
    <Kbd>Esc</Kbd> to put it back. In the note, <span class="text-ink">[[</span>,
    <span class="text-ink">#</span> and <span class="text-ink">@</span> open suggestions at the caret.
  </p>

  <div class="mt-5 grid gap-8 md:grid-cols-2">
    <div>
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Notes</p>
      <ul class="mt-2 space-y-1">
        {#each titles as title}
          <li class="text-sm text-ink">
            <InlineEdit
              bind:value={title}
              label="Note name"
              editLabel="Rename"
              required
              selectBaseName={title.includes('.')}
            />
          </li>
        {/each}
      </ul>
      <p class="mt-6 text-whisper uppercase tracking-widest text-ink-faint">Folder, with rules</p>
      <div class="mt-2 text-base font-bold text-ink">
        <InlineEdit
          bind:value={folder}
          label="Folder name"
          editLabel="Rename"
          placeholder="Untitled folder"
          required
          requiredLabel="A folder needs a name"
          validate={validateFolder}
        />
      </div>
    </div>

    <div>
      <MentionTextarea
        bind:value={body}
        label="Note"
        rows={6}
        {suggest}
        hint="Type [[ for a note, # for a tag, @ for a person"
        on:mention={(event) => (lastMention = `${event.detail.kind}: ${event.detail.item.label}`)}
      />
      {#if lastMention}
        <p class="mt-2 text-xs text-ink-faint">Inserted <span class="text-ink-soft">{lastMention}</span></p>
      {/if}
    </div>
  </div>
</section>

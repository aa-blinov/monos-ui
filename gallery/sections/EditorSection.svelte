<script>
  import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Eye,
    Italic,
    Link,
    List,
    ListOrdered,
    PanelRight,
    Strikethrough,
    Underline,
  } from 'lucide-svelte';
  import { CodeBlock, CopyButton, HoverCard, Kbd, ScrollArea, Toggle, ToggleGroup, Toolbar } from '../../src/index.js';

  let marks = ['bold'];
  let align = 'left';
  let list = '';
  let preview = false;
  let outline = true;

  const markOptions = [
    { value: 'bold', label: 'Bold', icon: Bold },
    { value: 'italic', label: 'Italic', icon: Italic },
    { value: 'underline', label: 'Underline', icon: Underline },
    { value: 'strike', label: 'Strikethrough', icon: Strikethrough },
    { value: 'code', label: 'Inline code', icon: Code },
  ];
  const alignOptions = [
    { value: 'left', label: 'Align left', icon: AlignLeft },
    { value: 'center', label: 'Align centre', icon: AlignCenter },
    { value: 'right', label: 'Align right', icon: AlignRight },
  ];
  const listOptions = [
    { value: 'bullet', label: 'Bulleted list', icon: List },
    { value: 'ordered', label: 'Numbered list', icon: ListOrdered },
  ];

  $: sampleClass = [
    marks.includes('bold') ? 'font-bold' : '',
    marks.includes('italic') ? 'italic' : '',
    marks.includes('underline') ? 'underline' : '',
    marks.includes('strike') ? 'line-through' : '',
    marks.includes('code') ? 'font-mono rounded-ui bg-surface-2 px-1' : '',
  ].join(' ');

  const snippet = `import preset from '@monos/ui/tailwind-preset';

export default {
  presets: [preset],
  content: [
    './src/**/*.{svelte,js}',
    './node_modules/@monos/ui/src/**/*.{svelte,js}',
  ],
};`;

  const longLine = `npm install github:aa-blinov/monos-ui && npx tailwindcss init -p && echo "import '@monos/ui/styles.css'" >> src/main.js`;

  const notes = Array.from({ length: 24 }, (_, index) => ({
    id: index,
    title: ['Roadmap', 'Standup', 'Rye bread', 'Garden', 'Tokens', 'Release'][index % 6] + ` ${index + 1}`,
    when: `${(index % 12) + 1} Nov`,
  }));
</script>

<section id="editor" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Editor tools</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    A toolbar is one tab stop: <Kbd>Tab</Kbd> enters it, arrows move inside. Marks can be combined, alignment is one at a
    time, a list can be switched off again.
  </p>

  <div class="mt-4 overflow-hidden rounded-ui border border-line">
    <Toolbar label="Formatting" variant="plain" class="border-b border-line bg-surface p-1.5">
      <ToggleGroup type="multiple" options={markOptions} bind:value={marks} iconOnly label="Text style" size="sm" />
      <span class="mx-1 h-5 w-px bg-line max-sm:hidden" role="separator" aria-orientation="vertical"></span>
      <ToggleGroup options={alignOptions} bind:value={align} iconOnly label="Alignment" size="sm" />
      <ToggleGroup options={listOptions} bind:value={list} allowEmpty iconOnly label="List" size="sm" />
      <span class="flex-1"></span>
      <Toggle bind:pressed={outline} label="Outline" iconOnly size="sm"
        ><PanelRight size={16} strokeWidth="1.7" /></Toggle
      >
      <Toggle bind:pressed={preview} size="sm" variant="outline"><Eye size={15} strokeWidth="1.7" />Preview</Toggle>
    </Toolbar>
    <div class="grid {outline ? 'md:grid-cols-[minmax(0,1fr)_12rem]' : ''}">
      <div class="p-5 text-sm leading-relaxed text-ink-soft" style="text-align: {align}">
        <p>
          The desk keeps <span class="text-ink {sampleClass}">one radius and warm paper</span>. Hover a link to see a
          preview:
          <HoverCard>
            <a
              slot="trigger"
              href="#tree"
              class="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">Roadmap.md</a
            >
            <p class="text-whisper uppercase tracking-widest text-ink-faint">work/monos</p>
            <p class="mt-1 text-sm font-bold">Roadmap</p>
            <p class="mt-1.5 text-xs leading-relaxed text-ink-soft">
              Command palette, tree, context menu and split panes first. Dates, toolbars and code next.
            </p>
            <p class="mt-3 flex items-center gap-2 text-whisper uppercase tracking-widest text-ink-faint">
              <Link size={12} strokeWidth="1.7" /> 3 backlinks, edited today
            </p>
          </HoverCard>
          {#if list}
            <svelte:element
              this={list === 'ordered' ? 'ol' : 'ul'}
              class="mt-3 ps-5 {list === 'ordered' ? 'list-decimal' : 'list-disc'}"
            >
              <li>Read the tokens</li>
              <li>Pick a palette</li>
            </svelte:element>
          {/if}
        </p>
        {#if preview}
          <p class="mt-4 rounded-ui border border-dashed border-line p-3 text-xs text-ink-faint">Preview is on.</p>
        {/if}
      </div>
      {#if outline}
        <div class="border-t border-line md:border-l md:border-t-0">
          <p class="px-4 pb-1 pt-3 text-whisper uppercase tracking-widest text-ink-faint">Recent</p>
          <ScrollArea maxHeight="11rem" label="Recent notes" class="px-2 pb-2">
            {#each notes as note (note.id)}
              <div
                class="flex items-center justify-between rounded-ui px-2 py-1.5 text-xs text-ink-soft hover:bg-surface"
              >
                <span class="truncate" dir="auto">{note.title}</span><span class="text-ink-faint">{note.when}</span>
              </div>
            {/each}
          </ScrollArea>
        </div>
      {/if}
    </div>
  </div>

  <div class="mt-6 grid gap-6 lg:grid-cols-2">
    <CodeBlock code={snippet} filename="tailwind.config.js" lineNumbers highlight={['5-6']} />
    <div class="min-w-0 space-y-4">
      <CodeBlock code={longLine} language="shell" />
      <CodeBlock code={longLine} language="shell, wrapped" wrap />
      <div class="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
        <CopyButton text="var(--ui-accent)" label="Copy token" variant="outline" />
        <span>An icon button on its own</span>
        <CopyButton text="npm run dev" label="Copy command" iconOnly={false} variant="outline" />
      </div>
    </div>
  </div>
</section>

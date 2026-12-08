<script>
  import { Button, Switch } from '../../src/index.js';

  let sync = true;

  const steps = [
    {
      title: 'Tailwind preset',
      description:
        'Tell Tailwind where the kit lives. The preset supplies the semantic colour, spacing and type names.',
      code: `import ui from '@monos/ui/tailwind-preset';

export default {
  presets: [ui],
  content: ['./src/**/*.{svelte,js}',
    './node_modules/@monos/ui/src/**/*.{svelte,js}'],
};`,
    },
    {
      title: 'Styles',
      description: 'Bring in the tokens, six themes and local typefaces once.',
      code: `import '@monos/ui/styles.css';`,
    },
    {
      title: 'Theme, mode and face',
      description: 'Set the three data attributes on the root. The preview settings above change the same values.',
      code: `<html data-theme="gruvbox"
  data-mode="dark"
  data-font="sans">`,
    },
    {
      title: 'A screen',
      description: 'Compose the parts. The host owns the words, data and behaviour.',
      code: `import { Button, Card } from '@monos/ui';

<Card>
  <Button>New note</Button>
</Card>`,
    },
  ];
</script>

<section id="start" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Quick start</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    Install, then make three small edits. The fourth step is a screen. After that every part below works in the theme
    and typeface you choose.
  </p>

  <div
    class="mt-5 grid overflow-hidden rounded-ui border border-line bg-surface shadow-rest lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]"
  >
    <ol class="divide-y divide-line">
      {#each steps as step, index}
        <li class="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 p-4 sm:p-5">
          <span class="pt-0.5 text-sm font-bold tabular-nums text-ink-faint">{index + 1}</span>
          <div class="min-w-0">
            <h3 class="text-sm font-bold">{step.title}</h3>
            <p class="mt-1 text-xs leading-relaxed text-ink-soft">{step.description}</p>
            <!-- A block that scrolls sideways must take keyboard focus (WCAG 2.1.1). -->
            <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
            <pre
              dir="ltr"
              tabindex="0"
              class="mt-3 overflow-x-auto rounded-ui border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink-soft"><code
                >{step.code}</code
              ></pre>
          </div>
        </li>
      {/each}
    </ol>

    <aside class="border-t border-line bg-canvas p-5 lg:border-s lg:border-t-0" aria-label="Live component specimen">
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-sm font-bold">A screen from the kit</h3>
        <span class="text-whisper font-bold uppercase tracking-widest text-accent-text">Live</span>
      </div>

      <div class="mt-5 border-b border-line pb-5">
        <p class="text-whisper uppercase tracking-widest text-ink-faint">Note</p>
        <p class="mt-2 text-lg font-bold tracking-tight">A note about the desk</p>
        <p class="mt-2 text-sm leading-relaxed text-ink-soft">
          Warm paper, one radius, and controls that explain themselves.
        </p>
      </div>

      <div class="mt-5 flex flex-wrap gap-2">
        <Button>New note</Button>
        <Button variant="secondary">Open</Button>
      </div>

      <div class="mt-6 border-t border-line pt-4">
        <Switch bind:checked={sync}>Sync automatically</Switch>
      </div>

      <p class="mt-6 text-xs leading-relaxed text-ink-soft">
        Next: the tokens, then actions and inputs, then content and layout.
        <a
          href="https://github.com/aa-blinov/monos-ui/blob/main/docs/components.md"
          class="underline underline-offset-2 transition-colors duration-fast hover:text-accent-text">Every prop</a
        > is in the docs.
      </p>
    </aside>
  </div>
</section>

<script>
  /**
   * A block of code with a header: a file name or language, and a copy button.
   * Line numbers and highlighted lines are optional; long lines scroll sideways
   * unless `wrap` is on. The kit ships no syntax engine. `html` takes markup a
   * host has already highlighted (Shiki, Prism) and must come from a trusted
   * highlighter, because it is inserted as HTML.
   *
   * `highlight` is a list of line numbers, or ranges written as `'3-5'`.
   */
  import { onDestroy, onMount } from 'svelte';
  import CopyButton from './CopyButton.svelte';

  export let code = '';
  export let html = '';
  export let language = '';
  export let filename = '';
  export let lineNumbers = false;
  export let highlight = [];
  export let wrap = false;
  export let copyable = true;
  export let copyLabel = 'Copy code';
  export let copiedLabel = 'Copied';
  export let maxHeight = '';
  export let label = '';
  export let codeLabel = 'Code';

  let className = '';
  export { className as class };

  // Copy must give plain code, never the highlighter's tags.
  const textOf = (markup) => {
    if (typeof DOMParser === 'undefined') return String(markup).replace(/<[^>]*>/g, '');
    return new DOMParser().parseFromString(`<pre>${markup}</pre>`, 'text/html').body.textContent || '';
  };
  $: source = (code ? String(code) : html ? textOf(html) : '').replace(/\n$/, '');
  $: lines = source.split('\n');
  $: marked = (() => {
    const set = new Set();
    for (const entry of highlight) {
      const [from, to] = String(entry).split('-').map(Number);
      for (let line = from; line <= (to || from); line += 1) set.add(line);
    }
    return set;
  })();
  $: gutter = String(lines.length).length;
  $: header = filename || language;

  // A block that scrolls must be reachable by keyboard (WCAG 2.1.1), so it
  // becomes a named, focusable region only while its content overflows.
  let scroller;
  let overflowing = false;
  let observer;

  function measure() {
    if (!scroller) return;
    overflowing = scroller.scrollWidth > scroller.clientWidth + 1 || scroller.scrollHeight > scroller.clientHeight + 1;
  }

  onMount(() => {
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(measure);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
  });

  onDestroy(() => observer?.disconnect());

  $: (code, html, wrap, void Promise.resolve().then(measure));
</script>

<figure class="group/code overflow-hidden rounded-ui border border-line bg-surface {className}">
  {#if header || copyable}
    <figcaption class="flex min-h-9 items-center justify-between gap-3 border-b border-line pl-3 pr-1">
      <span class="min-w-0 truncate text-whisper uppercase tracking-widest text-ink-faint" dir="auto">{header}</span>
      {#if copyable}
        <CopyButton text={source} label={copyLabel} {copiedLabel} />
      {/if}
    </figcaption>
  {/if}
  <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
  <!-- Code reads left to right in any language around it. -->
  <div
    bind:this={scroller}
    dir="ltr"
    role={overflowing ? 'region' : undefined}
    aria-label={overflowing ? label || header || codeLabel : undefined}
    tabindex={overflowing ? 0 : undefined}
    class="overflow-auto outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
    style={maxHeight ? `max-height: ${maxHeight}` : undefined}
  >
    {#if html}
      <!-- Highlighted markup is drawn whole: a token that spans lines (a block
           comment, a template string) would lose its style if cut per line.
           Line numbers sit in their own column; `highlight` needs plain `code`. -->
      <div class="flex min-w-full w-max">
        {#if lineNumbers}
          <pre
            class="select-none border-r border-line py-3 pl-3 pr-3 text-right font-mono text-xs leading-relaxed text-ink-faint"
            style="min-width: {gutter + 2.5}ch"
            aria-hidden="true">{#each lines as _, index}{index + 1}{'\n'}{/each}</pre>
        {/if}
        <pre
          class="flex-1 py-3 pr-4 font-mono text-xs leading-relaxed text-ink pl-4 {wrap
            ? 'whitespace-pre-wrap break-words'
            : ''}"><code class="block" data-language={language || undefined}>{@html html}</code></pre>
      </div>
    {:else}
      <pre
        class="min-w-full py-3 font-mono text-xs leading-relaxed text-ink {wrap
          ? 'whitespace-pre-wrap break-words'
          : 'w-max'}"><code class="block" data-language={language || undefined}
          >{#each lines as line, index}{@const number = index + 1}<span
              class="block pr-4 {marked.has(number)
                ? 'bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] shadow-[inset_2px_0_0_var(--ui-accent)]'
                : ''} {lineNumbers ? '' : 'pl-4'}"
              >{#if lineNumbers}<span
                  class="mr-4 inline-block select-none border-r border-line pl-3 pr-3 text-right text-ink-faint"
                  style="min-width: {gutter + 2.5}ch"
                  aria-hidden="true">{number}</span
                >{/if}{line || ' '}</span
            >{/each}</code
        ></pre>
    {/if}
  </div>
</figure>

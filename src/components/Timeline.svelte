<script>
  /**
   * A vertical feed of events, newest wherever the host puts it. Items are data:
   * `{ id, title, description?, time?, datetime?, tone?, icon? }`. `time` is
   * the text shown; `datetime` is the machine-readable value, and when it is
   * given the time is wrapped in a `<time>` element so assistive tech and
   * scrapers read the real moment, not "2 h ago".
   *
   * The list is an `<ol>` because the order carries meaning. Each item has a
   * dot on a line that runs to the next one; `tone` (neutral, accent, success,
   * warning, danger) colours the dot only, so the text stays readable in every
   * theme. `icon` is a component drawn inside a larger dot.
   *
   * The `item` slot replaces the body of an entry and receives `item` and
   * `index`; the dot and the line stay the kit's.
   */
  export let items = [];
  export let label = '';
  export let dense = false;
  // Said before a toned entry's title, so a failed step and a done one do not
  // differ by colour alone (WCAG 1.4.1). An empty word says nothing.
  export let toneLabels = { neutral: '', accent: '', success: 'Done', warning: 'Warning', danger: 'Problem' };

  let className = '';
  export { className as class };

  const dots = {
    neutral: 'bg-ink-muted forced-colors:bg-[CanvasText]',
    accent: 'bg-accent forced-colors:bg-[CanvasText]',
    success: 'bg-success forced-colors:bg-[CanvasText]',
    warning: 'bg-warning forced-colors:bg-[CanvasText]',
    danger: 'bg-danger forced-colors:bg-[CanvasText]',
  };
  const iconTones = {
    neutral: 'text-ink-soft',
    accent: 'text-accent-text',
    success: 'text-success-text',
    warning: 'text-warning-text',
    danger: 'text-danger-text',
  };
</script>

<ol aria-label={label || undefined} class="relative {className}">
  {#each items as item, index (item.id ?? `index-${index}`)}
    {@const tone = dots[item.tone] ? item.tone : 'neutral'}
    {@const last = index === items.length - 1}
    <li class="relative flex gap-3 {last ? '' : dense ? 'pb-3' : 'pb-5'}">
      <!-- The line spans the whole entry, its gap included, so entries meet and the
           thread runs unbroken from the first dot to the last; the dots sit on it. -->
      {#if items.length > 1}
        <span
          class="pointer-events-none absolute start-3 w-px -translate-x-1/2 bg-line forced-colors:bg-[CanvasText] {index ===
          0
            ? 'top-3'
            : 'top-0'} {last ? 'h-3' : 'bottom-0'}"
          aria-hidden="true"
        ></span>
      {/if}
      <div class="relative flex w-6 shrink-0 justify-center" aria-hidden="true">
        {#if item.icon}
          <span
            class="relative mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-line bg-surface {iconTones[
              tone
            ]}"
          >
            <svelte:component this={item.icon} size={12} strokeWidth="1.7" />
          </span>
        {:else}
          <span class="relative mt-2 h-2 w-2 rounded-full {dots[tone]}"></span>
        {/if}
      </div>
      <div class="min-w-0 flex-1 pt-0.5">
        <slot name="item" {item} {index}>
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p class="text-sm text-ink">
              {#if toneLabels[tone]}<span class="sr-only">{toneLabels[tone]}: </span>{/if}{item.title}
            </p>
            {#if item.time || item.datetime}
              {#if item.datetime}
                <time datetime={item.datetime} class="shrink-0 text-whisper tabular-nums text-ink-faint">
                  {item.time || item.datetime}
                </time>
              {:else}
                <span class="shrink-0 text-whisper tabular-nums text-ink-faint">{item.time}</span>
              {/if}
            {/if}
          </div>
          {#if item.description}
            <p class="mt-0.5 text-xs leading-relaxed text-ink-soft">{item.description}</p>
          {/if}
        </slot>
      </div>
    </li>
  {/each}
</ol>

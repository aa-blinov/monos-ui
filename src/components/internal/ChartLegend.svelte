<script>
  /**
   * The key under a chart: a swatch in each series' colour and shape, its name,
   * and an optional value. The row for the point under the pointer or the
   * keyboard is emphasised, so the key and the picture read together. It is
   * hidden from assistive tech: the chart's table and its spoken values already
   * carry every name and number.
   */
  import { markerPath } from '../../chart.js';

  export let items = [];
  export let active = null;
  export let shape = 'marker';

  let className = '';
  export { className as class };
</script>

<ul class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-soft {className}" aria-hidden="true">
  {#each items as item, index (index)}
    <li
      class="inline-flex min-w-0 items-center gap-1.5 transition-opacity duration-fast {active !== null &&
      active !== index
        ? 'opacity-50'
        : ''}"
    >
      <svg class="h-3 w-3 shrink-0" viewBox="0 0 12 12" style="color: {item.color}">
        {#if shape === 'square'}
          <rect x="1" y="1" width="10" height="10" rx="2" fill="currentColor" />
        {:else}
          <path d={markerPath(item.marker, 6, 6, 4)} fill="currentColor" />
        {/if}
      </svg>
      <span class="truncate {active === index ? 'text-ink' : ''}" dir="auto">{item.name}</span>
      {#if item.value !== undefined && item.value !== ''}
        <!-- Isolated, so right-to-left text does not reorder the digits and the dot. -->
        <bdi class="tabular-nums text-ink">{item.value}</bdi>
      {/if}
    </li>
  {/each}
</ul>

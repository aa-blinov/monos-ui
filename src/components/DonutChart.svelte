<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Parts of a whole: `items` is `{ label, value }[]`, drawn as a ring with the
   * total in the middle. Keep it to a handful of parts; past six the colours
   * repeat, so fold the tail into an "Other" item first.
   *
   * Pointing at a part, or stepping to it with the arrows, puts its name, value
   * and share in the middle and lifts its row in the legend. The ring is one
   * stop for the keyboard and speaks like a slider; Enter dispatches `select`
   * as a click does. A visually hidden table holds every number.
   *
   * `centerLabel` names the total ("Total", "Hours"). `format` turns a value
   * into text; shares use the `locale`'s percent format.
   */
  import { createEventDispatcher } from 'svelte';
  import { arcPath, makeFormatter, seriesColor, stepIndex } from '../chart.js';
  import ChartLegend from './internal/ChartLegend.svelte';
  import ChartTable from './internal/ChartTable.svelte';

  export let items = [];
  export let label = '';
  export let description = '';
  export let size = 200;
  export let thickness = 0.28;
  export let centerLabel = 'Total';
  export let format = null;
  export let locale = undefined;
  export let legend = true;
  export let labelsHeading = '';
  export let valueHeading = 'Value';
  export let shareHeading = 'Share';
  export let emptyLabel = 'No data';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const centreId = `ui-donut-centre-${uid}`;

  let hovered = null;
  let cursor = null;
  let focused = false;

  $: fmt = makeFormatter(format, locale);
  $: percent = (() => {
    try {
      return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
    } catch {
      return new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
    }
  })();
  $: parts = items.map((item) => ({ ...item, amount: Math.max(0, Number(item.value) || 0) }));
  $: total = parts.reduce((sum, part) => sum + part.amount, 0);
  $: share = (part) => (total > 0 ? part.amount / total : 0);

  $: radius = size / 2;
  $: outer = radius - 6;
  $: inner = outer * (1 - Math.min(0.9, Math.max(0.1, thickness)));
  // A hairline of air between parts, so two neighbours in close hues still part.
  $: gap = parts.filter((part) => part.amount > 0).length > 1 ? 0.012 : 0;

  $: arcs = (() => {
    let angle = 0;
    return parts.map((part, index) => {
      const sweep = total > 0 ? (part.amount / total) * Math.PI * 2 : 0;
      const start = angle;
      angle += sweep;
      return { index, start: start + gap / 2, end: start + sweep - gap / 2, empty: sweep <= gap };
    });
  })();

  $: active = hovered ?? (focused ? cursor : null);
  $: current = cursor ?? 0;
  $: spoken = (i) => (parts[i] ? `${parts[i].label}: ${fmt(parts[i].amount)}, ${percent.format(share(parts[i]))}` : '');

  $: legendItems = parts.map((part, index) => ({
    name: part.label,
    color: seriesColor(index),
    value: `${fmt(part.amount)} · ${percent.format(share(part))}`,
  }));
  $: tableRows = parts.map((part) => ({ label: part.label, cells: [fmt(part.amount), percent.format(share(part))] }));

  function onKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatch('select', { index: current, item: items[current] });
      return;
    }
    const next = stepIndex(event.key, current, parts.length);
    if (next === null) return;
    event.preventDefault();
    hovered = null;
    cursor = next;
  }

  function choose(index) {
    cursor = index;
    dispatch('select', { index, item: items[index] });
  }
</script>

<figure class="m-0 min-w-0 {className}" aria-label={label || undefined}>
  {#if description}
    <figcaption class="mb-2 text-xs text-ink-soft">{description}</figcaption>
  {/if}
  {#if !parts.length || total <= 0}
    <div
      class="flex items-center justify-center rounded-ui border border-dashed border-line text-xs text-ink-faint"
      style="height: {size}px"
    >
      {emptyLabel}
    </div>
  {:else}
    <div class="flex flex-wrap items-center gap-x-8 gap-y-4">
      <div
        role="slider"
        tabindex="0"
        aria-label={label}
        aria-valuemin="1"
        aria-valuemax={parts.length}
        aria-valuenow={current + 1}
        aria-valuetext={spoken(current)}
        class="relative shrink-0 rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)]"
        style="width: {size}px; height: {size}px"
        on:keydown={onKeydown}
        on:focus={() => (focused = true)}
        on:blur={() => (focused = false)}
      >
        <svg width={size} height={size} viewBox="0 0 {size} {size}" class="block" aria-hidden="true">
          {#each arcs as arc (arc.index)}
            {#if !arc.empty}
              <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
              <path
                d={arcPath(radius, radius, inner, active === arc.index ? outer + 4 : outer, arc.start, arc.end)}
                class="cursor-pointer transition-opacity duration-fast"
                style="fill: {seriesColor(arc.index)}; opacity: {active === null || active === arc.index ? 1 : 0.45}"
                on:pointerenter={() => (hovered = arc.index)}
                on:pointerleave={() => (hovered = null)}
                on:click={() => choose(arc.index)}
              />
            {/if}
          {/each}
        </svg>
        <div
          id={centreId}
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[18%] text-center"
        >
          <span class="max-w-full truncate text-xs text-ink-soft" dir="auto"
            >{active !== null ? parts[active].label : centerLabel}</span
          >
          <span class="text-xl font-bold tabular-nums leading-tight text-ink">
            {active !== null ? fmt(parts[active].amount) : fmt(total)}
          </span>
          {#if active !== null}
            <span class="text-xs tabular-nums text-ink-soft">{percent.format(share(parts[active]))}</span>
          {/if}
        </div>
      </div>
      {#if legend}
        <ChartLegend
          class="min-w-0 flex-1 basis-40 flex-col !flex-nowrap"
          items={legendItems}
          {active}
          shape="square"
        />
      {/if}
    </div>
    <ChartTable caption={label} heading={labelsHeading} columns={[valueHeading, shareHeading]} rows={tableRows} />
  {/if}
</figure>

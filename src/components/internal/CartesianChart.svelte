<script>
  /**
   * The body of LineChart and BarChart: axes, grid, marks, the tooltip, the
   * keyboard and the data table. The two public components only choose `kind`
   * and pass their props through.
   */
  import { createEventDispatcher } from 'svelte';
  import {
    fitText,
    labelStep,
    makeFormatter,
    markerPath,
    niceScale,
    seriesColor,
    seriesMarker,
    stepIndex,
    textWidth,
    valueRange,
  } from '../../chart.js';
  import ChartLegend from './ChartLegend.svelte';
  import ChartTable from './ChartTable.svelte';

  export let kind = 'line';
  export let labels = [];
  export let series = [];
  export let label = '';
  export let description = '';
  export let height = null;
  export let area = false;
  export let stacked = false;
  export let orientation = 'vertical';
  export let min = null;
  export let max = null;
  export let format = null;
  export let locale = undefined;
  export let legend = true;
  export let markers = 'auto';
  export let labelsHeading = '';
  export let emptyLabel = 'No data';
  export let missingLabel = 'no value';
  export let className = '';

  const dispatch = createEventDispatcher();
  const FALLBACK_WIDTH = 640;

  let measured = 0;
  let hovered = null;
  let cursor = null;
  let focused = false;

  $: width = measured > 0 ? measured : FALLBACK_WIDTH;
  $: count = labels.length;
  // Fewer labels can leave the keyboard or the pointer past the end.
  $: if (cursor !== null && cursor >= count) cursor = count ? count - 1 : null;
  $: if (hovered !== null && hovered >= count) hovered = null;
  $: horizontal = kind === 'bar' && orientation === 'horizontal';
  $: fmt = makeFormatter(format, locale);
  $: valueAt = (s, i) => {
    const value = s?.values?.[i];
    return value === null || value === undefined || value === '' ? null : Number(value);
  };

  // Stacked bars sum positives upward and negatives downward from zero.
  $: totals = labels.map((_, i) => {
    let up = 0;
    let down = 0;
    for (const s of series) {
      const value = valueAt(s, i);
      if (!Number.isFinite(value)) continue;
      if (value >= 0) up += value;
      else down += value;
    }
    return { up, down };
  });
  $: extent =
    kind === 'bar' && stacked
      ? valueRange(
          totals.flatMap((total) => [total.up, total.down]),
          { min, max },
        )
      : valueRange(
          series.flatMap((s) => labels.map((_, i) => valueAt(s, i))),
          { min, max, zero: kind === 'bar' || area },
        );

  $: chartHeight = height ?? (horizontal ? Math.max(120, count * 28 + 30) : 240);

  // The value axis first, since its labels decide how much room the plot gets.
  $: roughPlot = horizontal ? width * 0.6 : chartHeight - 32;
  $: scale = niceScale(extent[0], extent[1], Math.max(2, Math.floor(roughPlot / (horizontal ? 90 : 44))));
  $: tickText = scale.ticks.map((value) => fmt(value));

  $: pad = horizontal
    ? {
        top: 4,
        bottom: 22,
        left: Math.min(Math.max(...labels.map((text) => textWidth(text)), 0) + 14, width * 0.4),
        right: Math.max(12, textWidth(tickText.at(-1) ?? '') / 2 + 4),
      }
    : {
        top: 10,
        bottom: 24,
        left: Math.max(...tickText.map((text) => textWidth(text)), 0) + 12,
        right: 14,
      };
  $: plotW = Math.max(10, width - pad.left - pad.right);
  $: plotH = Math.max(10, chartHeight - pad.top - pad.bottom);
  $: span = scale.max - scale.min || 1;
  $: valuePos = (value) =>
    horizontal
      ? pad.left + ((value - scale.min) / span) * plotW
      : pad.top + plotH - ((value - scale.min) / span) * plotH;
  $: zero = valuePos(Math.min(Math.max(0, scale.min), scale.max));

  // Where each label sits along the category axis.
  $: band = count ? (horizontal ? plotH : plotW) / count : 0;
  $: centre = (i) => {
    if (kind === 'line') return pad.left + (count <= 1 ? plotW / 2 : (i * plotW) / (count - 1));
    return (horizontal ? pad.top : pad.left) + band * (i + 0.5);
  };
  $: step = horizontal ? 1 : labelStep(labels, plotW);

  $: lines =
    kind === 'line'
      ? series.map((s, index) => {
          const segments = [];
          let current = [];
          labels.forEach((_, i) => {
            const value = valueAt(s, i);
            if (Number.isFinite(value)) current.push([centre(i), valuePos(value)]);
            else if (current.length) {
              segments.push(current);
              current = [];
            }
          });
          if (current.length) segments.push(current);
          const path = segments
            .map((points) => points.map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join(''))
            .join('');
          const fill = segments
            .map(
              (points) =>
                `M${points[0][0]} ${zero}` +
                points.map(([x, y]) => `L${x} ${y}`).join('') +
                `L${points.at(-1)[0]} ${zero}Z`,
            )
            .join('');
          return { index, color: seriesColor(index), marker: seriesMarker(index), path, fill, segments };
        })
      : [];

  $: showMarkers = markers === 'always' || (markers === 'auto' && count <= 30);

  $: bars =
    kind === 'bar'
      ? labels.flatMap((_, i) => {
          const middle = centre(i);
          const out = [];
          if (stacked) {
            const thick = band * 0.56;
            let up = 0;
            let down = 0;
            series.forEach((s, index) => {
              const value = valueAt(s, i);
              if (!Number.isFinite(value) || value === 0) return;
              const from = value >= 0 ? up : down;
              const to = from + value;
              if (value >= 0) up = to;
              else down = to;
              out.push(rect(middle - thick / 2, thick, from, to, index, i));
            });
          } else {
            const group = band * 0.72;
            const thick = group / Math.max(1, series.length);
            const gap = series.length > 1 ? Math.min(2, thick * 0.15) : 0;
            series.forEach((s, index) => {
              const value = valueAt(s, i);
              if (!Number.isFinite(value)) return;
              out.push(rect(middle - group / 2 + index * thick + gap / 2, thick - gap, 0, value, index, i));
            });
          }
          return out;
        })
      : [];

  function rect(start, thick, from, to, index, i) {
    const a = valuePos(from);
    const b = valuePos(to);
    const low = Math.min(a, b);
    const long = Math.max(Math.abs(b - a), 1);
    return horizontal
      ? { x: low, y: start, w: long, h: thick, color: seriesColor(index), key: `${i}-${index}` }
      : { x: start, y: low, w: thick, h: long, color: seriesColor(index), key: `${i}-${index}` };
  }

  // The point the tooltip, the guide and the spoken value describe.
  $: active = hovered ?? (focused ? cursor : null);
  $: current = cursor ?? (count ? count - 1 : 0);
  $: spoken = (i) =>
    count
      ? `${labels[i]}: ${series
          .map((s) => {
            const value = valueAt(s, i);
            return `${s.name} ${Number.isFinite(value) ? fmt(value) : missingLabel}`;
          })
          .join(', ')}`
      : '';

  $: legendItems = series.map((s, index) => ({
    name: s.name,
    color: seriesColor(index),
    marker: seriesMarker(index),
    value: active !== null ? (Number.isFinite(valueAt(s, active)) ? fmt(valueAt(s, active)) : '–') : undefined,
  }));
  $: tableRows = labels.map((text, i) => ({
    label: text,
    cells: series.map((s) => (Number.isFinite(valueAt(s, i)) ? fmt(valueAt(s, i)) : missingLabel)),
  }));

  function indexAt(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const scaleX = box.width ? width / box.width : 1;
    const x = (event.clientX - box.left) * scaleX;
    const y = (event.clientY - box.top) * scaleX;
    if (!count) return null;
    let i;
    if (kind === 'line') i = Math.round(((x - pad.left) / plotW) * (count - 1));
    else if (horizontal) i = Math.floor((y - pad.top) / band);
    else i = Math.floor((x - pad.left) / band);
    return Math.min(count - 1, Math.max(0, Number.isFinite(i) ? i : 0));
  }

  function onPointerMove(event) {
    hovered = indexAt(event);
  }

  function onPointerLeave() {
    hovered = null;
  }

  function onClick(event) {
    const index = indexAt(event);
    if (index === null) return;
    cursor = index;
    dispatch('select', { index, label: labels[index] });
  }

  function onKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatch('select', { index: current, label: labels[current] });
      return;
    }
    // A horizontal chart lists its labels top to bottom, so Down goes forward there.
    let key = event.key;
    if (horizontal && (key === 'ArrowUp' || key === 'ArrowDown')) key = key === 'ArrowUp' ? 'ArrowLeft' : 'ArrowRight';
    const next = stepIndex(key, current, count);
    if (next === null) return;
    event.preventDefault();
    hovered = null;
    cursor = next;
  }

  // The tooltip stays inside the chart: past the middle it opens on the other side.
  $: tip =
    active === null
      ? null
      : horizontal
        ? {
            left: pad.left + 8,
            top: centre(active) + band / 2 + 4,
            flipX: false,
            flipY: centre(active) > chartHeight / 2,
            shift: band + 8,
          }
        : { left: centre(active), top: pad.top, flipX: centre(active) > width / 2, flipY: false, shift: 0 };
</script>

<figure class="m-0 min-w-0 {className}" aria-label={label || undefined}>
  {#if description}
    <figcaption class="mb-2 text-xs text-ink-soft">{description}</figcaption>
  {/if}
  {#if !count || !series.length}
    <div
      class="flex items-center justify-center rounded-ui border border-dashed border-line text-xs text-ink-faint"
      style="height: {chartHeight}px"
    >
      {emptyLabel}
    </div>
  {:else}
    <div
      bind:clientWidth={measured}
      dir="ltr"
      role="slider"
      tabindex="0"
      aria-label={label}
      aria-valuemin="1"
      aria-valuemax={count}
      aria-valuenow={current + 1}
      aria-valuetext={spoken(current)}
      class="relative touch-pan-y select-none rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)]"
      on:keydown={onKeydown}
      on:focus={() => (focused = true)}
      on:blur={() => (focused = false)}
    >
      <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
      <svg
        width="100%"
        height={chartHeight}
        viewBox="0 0 {width} {chartHeight}"
        class="block overflow-visible"
        aria-hidden="true"
        on:pointermove={onPointerMove}
        on:pointerleave={onPointerLeave}
        on:click={onClick}
      >
        <!-- Grid and value axis -->
        {#each scale.ticks as value, t (t)}
          {#if horizontal}
            <line
              x1={valuePos(value)}
              x2={valuePos(value)}
              y1={pad.top}
              y2={pad.top + plotH}
              style="stroke: var(--ui-line)"
            />
            <text
              x={valuePos(value)}
              y={chartHeight - 6}
              text-anchor="middle"
              class="tabular-nums"
              style="fill: var(--ui-ink-faint); font-size: 11px">{tickText[t]}</text
            >
          {:else}
            <line
              x1={pad.left}
              x2={pad.left + plotW}
              y1={valuePos(value)}
              y2={valuePos(value)}
              style="stroke: var(--ui-line)"
            />
            <text
              x={pad.left - 8}
              y={valuePos(value)}
              dy="0.32em"
              text-anchor="end"
              class="tabular-nums"
              style="fill: var(--ui-ink-faint); font-size: 11px">{tickText[t]}</text
            >
          {/if}
        {/each}
        {#if scale.min < 0 && scale.max > 0}
          {#if horizontal}
            <line x1={zero} x2={zero} y1={pad.top} y2={pad.top + plotH} style="stroke: var(--ui-line-strong)" />
          {:else}
            <line x1={pad.left} x2={pad.left + plotW} y1={zero} y2={zero} style="stroke: var(--ui-line-strong)" />
          {/if}
        {/if}

        <!-- Category axis -->
        {#each labels as text, i (i)}
          {#if horizontal}
            <text
              x={pad.left - 8}
              y={centre(i)}
              dy="0.32em"
              text-anchor="end"
              style="fill: var(--ui-ink-soft); font-size: 11px">{fitText(text, pad.left - 12)}</text
            >
          {:else if i % step === 0}
            <text
              x={centre(i)}
              y={pad.top + plotH + 16}
              text-anchor={kind === 'line' && count > 1 && i === count - 1 ? 'end' : 'middle'}
              style="fill: var(--ui-ink-soft); font-size: 11px">{text}</text
            >
          {/if}
        {/each}

        <!-- The band or guide under the active point -->
        {#if active !== null}
          {#if kind === 'line'}
            <line
              x1={centre(active)}
              x2={centre(active)}
              y1={pad.top}
              y2={pad.top + plotH}
              style="stroke: var(--ui-line-strong)"
            />
          {:else if horizontal}
            <rect
              x={pad.left}
              y={centre(active) - band / 2}
              width={plotW}
              height={band}
              style="fill: var(--ui-ink); opacity: 0.06"
            />
          {:else}
            <rect
              x={centre(active) - band / 2}
              y={pad.top}
              width={band}
              height={plotH}
              style="fill: var(--ui-ink); opacity: 0.06"
            />
          {/if}
        {/if}

        <!-- Marks -->
        {#each bars as bar (bar.key)}
          <rect
            x={bar.x}
            y={bar.y}
            width={bar.w}
            height={bar.h}
            rx={stacked ? 0 : Math.min(2, bar.w / 2)}
            style="fill: {bar.color}"
          />
        {/each}
        {#each lines as line (line.index)}
          {#if area}
            <path d={line.fill} style="fill: {line.color}; opacity: 0.12" />
          {/if}
          <path
            d={line.path}
            fill="none"
            stroke-width="2"
            stroke-linejoin="round"
            stroke-linecap="round"
            style="stroke: {line.color}"
          />
          {#each line.segments as points, k (k)}
            {#if showMarkers || points.length === 1}
              {#each points as [x, y], p (p)}
                <path d={markerPath(line.marker, x, y, 3)} style="fill: {line.color}" />
              {/each}
            {/if}
          {/each}
        {/each}
        {#if kind === 'line' && active !== null}
          {#each lines as line (line.index)}
            {#if Number.isFinite(valueAt(series[line.index], active))}
              <path
                d={markerPath(line.marker, centre(active), valuePos(valueAt(series[line.index], active)), 5)}
                stroke-width="2"
                style="fill: {line.color}; stroke: var(--ui-bg)"
              />
            {/if}
          {/each}
        {/if}
      </svg>

      {#if tip}
        <div
          class="pointer-events-none absolute z-10 min-w-[8rem] max-w-[16rem] rounded-ui border border-line bg-canvas px-3 py-2 text-xs text-ink shadow-lift"
          style="left: {tip.left}px; top: {tip.top}px; transform: translate({tip.flipX
            ? 'calc(-100% - 12px)'
            : '12px'}, {tip.flipY ? `calc(-100% - ${tip.shift}px)` : '0'})"
          aria-hidden="true"
        >
          <p class="mb-1 font-bold">{labels[active]}</p>
          <ul class="space-y-0.5">
            {#each series as s, index (index)}
              <li class="flex items-center gap-2">
                <svg class="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" style="color: {seriesColor(index)}">
                  {#if kind === 'bar'}
                    <rect x="1" y="1" width="10" height="10" rx="2" fill="currentColor" />
                  {:else}
                    <path d={markerPath(seriesMarker(index), 6, 6, 4)} fill="currentColor" />
                  {/if}
                </svg>
                <span class="min-w-0 flex-1 truncate text-ink-soft" dir="auto">{s.name}</span>
                <span class="tabular-nums">{Number.isFinite(valueAt(s, active)) ? fmt(valueAt(s, active)) : '–'}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>

    {#if legend && series.length > 1}
      <ChartLegend class="mt-3" items={legendItems} shape={kind === 'bar' ? 'square' : 'marker'} />
    {/if}
    <ChartTable caption={label} heading={labelsHeading} columns={series.map((s) => s.name)} rows={tableRows} />
  {/if}
</figure>

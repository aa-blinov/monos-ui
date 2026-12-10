<script context="module">
  let instances = 0;
</script>

<script>
  /**
   * Points on two number axes, for how one measure goes with another: length
   * and edits, price and sales. `series` is `{ name, points }[]`, each point
   * `{ x, y, label? }`; a point without two numbers is left out. Both axes get
   * round ends around the data and do not have to start at zero. `xMin`,
   * `xMax`, `yMin` and `yMax` pin them.
   *
   * The chart is one stop for the keyboard and speaks like a slider over the
   * points from left to right: arrows, Home, End and PageUp/PageDown move, the
   * point is read out ("Draft, Notes: Words 120, Edits 3") and shown in the
   * tooltip, and Enter dispatches `select` with `{ series, index, point }` as a
   * click on a point does. A visually hidden table lists every point under
   * `seriesHeading` and `pointHeading`. Each series has a marker shape as well
   * as a colour. The plot reads left to right in either direction, as numbers
   * do.
   *
   * `label` names the chart and captions its table; `xLabel` and `yLabel` name
   * the axes. `xFormat` and `format` turn x and y into text; otherwise the
   * `locale`'s digits are used. `r` is the marker radius in pixels.
   */
  import { createEventDispatcher } from 'svelte';
  import {
    labelStep,
    makeFormatter,
    markerPath,
    niceScale,
    seriesColor,
    seriesMarker,
    stepIndex,
    textWidth,
    valueRange,
  } from '../chart.js';
  import ChartLegend from './internal/ChartLegend.svelte';
  import ChartTable from './internal/ChartTable.svelte';

  /** @type {{ name: string; points: { x: number | null; y: number | null; label?: string }[] }[]} */
  export let series = [];
  export let label = '';
  export let description = '';
  export let height = 280;
  export let xLabel = '';
  export let yLabel = '';
  /** @type {number | null} */
  export let xMin = null;
  /** @type {number | null} */
  export let xMax = null;
  /** @type {number | null} */
  export let yMin = null;
  /** @type {number | null} */
  export let yMax = null;
  /** @type {((value: number) => string) | null} */
  export let xFormat = null;
  /** @type {((value: number) => string) | null} */
  export let format = null;
  /** @type {string | undefined} */
  export let locale = undefined;
  export let legend = true;
  export let r = 4;
  export let seriesHeading = 'Series';
  export let pointHeading = 'Point';
  export let emptyLabel = 'No data';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const FALLBACK_WIDTH = 640;
  // How far from a point the pointer may be and still mean it.
  const REACH = 24;
  const clipId = `ui-scatter-clip-${(instances += 1)}`;

  let measured = 0;
  let hovered = null;
  let cursor = null;
  let focused = false;

  $: width = measured > 0 ? measured : FALLBACK_WIDTH;
  $: fx = makeFormatter(xFormat, locale);
  $: fy = makeFormatter(format, locale);
  $: xName = xLabel || 'x';
  $: yName = yLabel || 'y';
  $: num = (value) => (value === null || value === undefined || value === '' ? NaN : Number(value));

  $: list = Array.isArray(series) ? series : [];
  // Every point with two numbers, in series order, for the table.
  $: points = list.flatMap((s, si) =>
    (s?.points ?? []).flatMap((point, index) => {
      const x = num(point?.x);
      const y = num(point?.y);
      return Number.isFinite(x) && Number.isFinite(y) ? [{ si, index, x, y, label: point.label ?? '', point }] : [];
    }),
  );
  $: xExtent = pinned(
    points.map((p) => p.x),
    xMin,
    xMax,
  );
  $: yExtent = pinned(
    points.map((p) => p.y),
    yMin,
    yMax,
  );
  // A point outside a pinned range is not drawn or reachable; the table still lists it.
  $: shown = points.filter((p) => p.x >= xExtent[0] && p.x <= xExtent[1] && p.y >= yExtent[0] && p.y <= yExtent[1]);
  // The keyboard walks them left to right, lower first where two share an x.
  $: order = [...shown].sort((a, b) => a.x - b.x || a.y - b.y || a.si - b.si);
  $: count = order.length;
  // Fewer points can leave the keyboard or the pointer past the end.
  $: if (cursor !== null && cursor >= count) cursor = count ? count - 1 : null;
  $: if (hovered !== null && hovered >= count) hovered = null;

  // The data's span, with a pinned end taking precedence. An end pinned beyond
  // all the data keeps its side, and the other end follows the data's span, so
  // the axis never turns over.
  function pinned(values, min, max) {
    const pinLow = min !== null && min !== undefined && Number.isFinite(Number(min));
    const pinHigh = max !== null && max !== undefined && Number.isFinite(Number(max));
    const [dataLow, dataHigh] = valueRange(values, { zero: false });
    let low = pinLow ? Number(min) : dataLow;
    let high = pinHigh ? Number(max) : dataHigh;
    if (low < high) return [low, high];
    const span = dataHigh - dataLow || Math.abs(pinLow ? low : high) || 1;
    if (pinLow && !pinHigh) high = low + span;
    else if (pinHigh && !pinLow) low = high - span;
    else if (low > high) [low, high] = [high, low];
    return [low, high];
  }
  $: yScale = niceScale(yExtent[0], yExtent[1], Math.max(2, Math.floor((height - 40) / 44)));
  $: yTicks = yScale.ticks.map((value) => fy(value));
  $: pad = {
    top: 10,
    right: 14,
    bottom: 24 + (xLabel ? 18 : 0),
    left: Math.max(...yTicks.map((text) => textWidth(text)), 0) + 12 + (yLabel ? 18 : 0),
  };
  $: plotW = Math.max(10, width - pad.left - pad.right);
  $: plotH = Math.max(10, height - pad.top - pad.bottom);
  $: xScale = niceScale(xExtent[0], xExtent[1], Math.max(2, Math.floor(plotW / 80)));
  $: xTicks = xScale.ticks.map((value) => fx(value));
  $: xStep = labelStep(xTicks, plotW);
  $: xPos = (value) => pad.left + ((value - xScale.min) / (xScale.max - xScale.min || 1)) * plotW;
  $: yPos = (value) => pad.top + plotH - ((value - yScale.min) / (yScale.max - yScale.min || 1)) * plotH;

  $: active = hovered ?? (focused ? (cursor ?? 0) : null);
  $: current = cursor ?? 0;
  $: activePoint = active === null ? null : order[active];
  $: spoken = (p) =>
    p ? `${p.label ? `${p.label}, ` : ''}${list[p.si]?.name ?? ''}: ${xName} ${fx(p.x)}, ${yName} ${fy(p.y)}` : '';

  $: legendItems = list.flatMap((s, index) =>
    s ? [{ si: index, name: s.name ?? '', color: seriesColor(index), marker: seriesMarker(index) }] : [],
  );
  $: hasPointLabels = points.some((p) => p.label);
  $: tableRows = points.map((p) => ({
    label: list[p.si]?.name ?? '',
    cells: [...(hasPointLabels ? [p.label] : []), fx(p.x), fy(p.y)],
  }));

  function nearest(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = box.width ? width / box.width : 1;
    const x = (event.clientX - box.left) * ratio;
    const y = (event.clientY - box.top) * ratio;
    let best = null;
    let bestDistance = REACH;
    order.forEach((p, i) => {
      const distance = Math.hypot(xPos(p.x) - x, yPos(p.y) - y);
      if (distance <= bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  }

  function choose(i) {
    const p = order[i];
    if (p) dispatch('select', { series: p.si, index: p.index, point: p.point });
  }

  function onClick(event) {
    const i = nearest(event);
    if (i === null) return;
    cursor = i;
    choose(i);
  }

  function onKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(current);
      return;
    }
    const next = stepIndex(event.key, current, count);
    if (next === null) return;
    event.preventDefault();
    hovered = null;
    cursor = next;
  }

  // The tooltip stays inside the chart: past the middle it opens on the other side.
  $: tip = activePoint
    ? {
        left: xPos(activePoint.x),
        top: yPos(activePoint.y),
        flipX: xPos(activePoint.x) > width / 2,
        flipY: yPos(activePoint.y) > height / 2,
      }
    : null;
</script>

<figure class="m-0 min-w-0 {className}" aria-label={label || undefined}>
  {#if description}
    <figcaption class="mb-2 text-xs text-ink-soft">{description}</figcaption>
  {/if}
  {#if !count}
    <div
      class="flex items-center justify-center rounded-ui border border-dashed border-line text-xs text-ink-faint"
      style="height: {height}px"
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
      aria-valuetext={spoken(order[current])}
      class="relative touch-pan-y select-none rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)]"
      on:keydown={onKeydown}
      on:focus={() => (focused = true)}
      on:blur={() => (focused = false)}
    >
      <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
      <svg
        width="100%"
        {height}
        viewBox="0 0 {width} {height}"
        class="block overflow-visible"
        aria-hidden="true"
        on:pointermove={(event) => (hovered = nearest(event))}
        on:pointerleave={() => (hovered = null)}
        on:click={onClick}
      >
        {#each yScale.ticks as value, t (t)}
          <line x1={pad.left} x2={pad.left + plotW} y1={yPos(value)} y2={yPos(value)} style="stroke: var(--ui-line)" />
          <text
            x={pad.left - 8}
            y={yPos(value)}
            dy="0.32em"
            text-anchor="end"
            class="tabular-nums"
            style="fill: var(--ui-ink-faint); font-size: 11px">{yTicks[t]}</text
          >
        {/each}
        {#each xScale.ticks as value, t (t)}
          <line x1={xPos(value)} x2={xPos(value)} y1={pad.top} y2={pad.top + plotH} style="stroke: var(--ui-line)" />
          {#if t % xStep === 0}
            <text
              x={xPos(value)}
              y={pad.top + plotH + 16}
              text-anchor={t === xScale.ticks.length - 1 ? 'end' : 'middle'}
              class="tabular-nums"
              style="fill: var(--ui-ink-faint); font-size: 11px">{xTicks[t]}</text
            >
          {/if}
        {/each}
        {#if xLabel}
          <text
            x={pad.left + plotW / 2}
            y={height - 4}
            text-anchor="middle"
            style="fill: var(--ui-ink-soft); font-size: 11px">{xLabel}</text
          >
        {/if}
        {#if yLabel}
          <text
            transform="translate(11 {pad.top + plotH / 2}) rotate(-90)"
            text-anchor="middle"
            style="fill: var(--ui-ink-soft); font-size: 11px">{yLabel}</text
          >
        {/if}

        {#if activePoint}
          <line
            x1={xPos(activePoint.x)}
            x2={xPos(activePoint.x)}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke-dasharray="3 3"
            style="stroke: var(--ui-line-strong)"
          />
          <line
            x1={pad.left}
            x2={pad.left + plotW}
            y1={yPos(activePoint.y)}
            y2={yPos(activePoint.y)}
            stroke-dasharray="3 3"
            style="stroke: var(--ui-line-strong)"
          />
        {/if}

        <!-- The plot plus room for a marker on its edge: nothing spills past the axes or the chart. -->
        <clipPath id={clipId}>
          <rect x={pad.left - r - 3} y={pad.top - r - 3} width={plotW + 2 * r + 6} height={plotH + 2 * r + 6} />
        </clipPath>
        <g clip-path="url(#{clipId})">
          {#each shown as p (`${p.si}-${p.index}`)}
            <path
              data-series={p.si}
              d={markerPath(seriesMarker(p.si), xPos(p.x), yPos(p.y), r)}
              fill-opacity="0.85"
              style="fill: {seriesColor(p.si)}"
            />
          {/each}
          {#if activePoint}
            <path
              d={markerPath(seriesMarker(activePoint.si), xPos(activePoint.x), yPos(activePoint.y), r + 2)}
              stroke-width="2"
              style="fill: {seriesColor(activePoint.si)}; stroke: var(--ui-bg)"
            />
          {/if}
        </g>
      </svg>

      {#if tip}
        <div
          class="pointer-events-none absolute z-10 min-w-[8rem] max-w-[16rem] rounded-ui border border-line bg-canvas px-3 py-2 text-xs text-ink shadow-lift"
          style="left: {tip.left}px; top: {tip.top}px; transform: translate({tip.flipX
            ? 'calc(-100% - 12px)'
            : '12px'}, {tip.flipY ? 'calc(-100% - 12px)' : '12px'})"
          aria-hidden="true"
        >
          <p class="mb-1 flex items-center gap-2 font-bold">
            <svg class="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" style="color: {seriesColor(activePoint.si)}">
              <path d={markerPath(seriesMarker(activePoint.si), 6, 6, 4)} fill="currentColor" />
            </svg>
            <span class="min-w-0 truncate" dir="auto">{activePoint.label || list[activePoint.si]?.name}</span>
          </p>
          {#if activePoint.label}
            <p class="mb-1 truncate text-ink-soft" dir="auto">{list[activePoint.si]?.name}</p>
          {/if}
          <dl class="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
            <dt class="text-ink-soft">{xName}</dt>
            <dd class="m-0 text-end tabular-nums">{fx(activePoint.x)}</dd>
            <dt class="text-ink-soft">{yName}</dt>
            <dd class="m-0 text-end tabular-nums">{fy(activePoint.y)}</dd>
          </dl>
        </div>
      {/if}
    </div>

    {#if legend && legendItems.length > 1}
      <ChartLegend
        class="mt-3"
        items={legendItems}
        active={activePoint ? legendItems.findIndex((item) => item.si === activePoint.si) : null}
      />
    {/if}
  {/if}
  <!-- Every point, also one outside a pinned range or with nothing to draw. -->
  {#if points.length}
    <ChartTable
      caption={label}
      heading={seriesHeading}
      columns={[...(hasPointLabels ? [pointHeading] : []), xName, yName]}
      rows={tableRows}
    />
  {/if}
</figure>

<script>
  /**
   * A trend the size of a word: one line through `values`, with no axes, for a
   * stat, a table cell or a list row. A null or non-numeric value leaves a gap;
   * a value alone between gaps is drawn as a dot, so it is not lost. A flat run
   * sits mid-height.
   *
   * `label` names it, and it is read as one image: the label and a summary of
   * the run ("Signups: from 12 to 18, low 9, high 20"), built from `fromLabel`,
   * `toLabel`, `lowLabel` and `highLabel` with the `locale`'s digits or
   * `format`. Without a label it is decoration and hidden, for a place whose
   * text already carries the numbers.
   *
   * tone: accent | success | warning | danger | info | neutral | current
   *
   * `area` fills under the line, `dot` marks the last value and `extremes` the
   * highest and lowest. `width` and `height` take a number of pixels or any
   * CSS length; the default follows the text size around it.
   */
  import { makeFormatter } from '../chart.js';

  /** @type {(number | null | undefined)[]} */
  export let values = [];
  export let label = '';
  export let tone = 'accent';
  export let area = false;
  export let dot = true;
  export let extremes = false;
  /** @type {number | string} */
  export let width = '6em';
  /** @type {number | string} */
  export let height = '1.5em';
  /** @type {((value: number) => string) | null} */
  export let format = null;
  /** @type {string | undefined} */
  export let locale = undefined;
  export let fromLabel = 'from';
  export let toLabel = 'to';
  export let lowLabel = 'low';
  export let highLabel = 'high';
  export let emptyLabel = 'No data';

  let className = '';
  export { className as class };

  const TONES = {
    accent: 'var(--ui-accent-text)',
    success: 'var(--ui-success-text)',
    warning: 'var(--ui-warning-text)',
    danger: 'var(--ui-danger-text)',
    info: 'var(--ui-info-text)',
    neutral: 'var(--ui-ink-soft)',
    current: 'currentColor',
  };

  let measuredW = 0;
  let measuredH = 0;

  // Server rendering and a first paint measure nothing: a size in pixels is the
  // box itself, and a length falls back to the default size in a 16px font.
  $: w = measuredW > 0 ? measuredW : typeof width === 'number' && width > 0 ? width : 96;
  $: h = measuredH > 0 ? measuredH : typeof height === 'number' && height > 0 ? height : 24;
  $: size = (value) => (typeof value === 'number' ? `${value}px` : value);
  $: fmt = makeFormatter(format, locale);

  $: numbers = (Array.isArray(values) ? values : []).map((value) =>
    value === null || value === undefined || value === '' ? NaN : Number(value),
  );
  $: finite = numbers.filter((value) => Number.isFinite(value));
  $: low = finite.length ? Math.min(...finite) : 0;
  $: high = finite.length ? Math.max(...finite) : 0;

  // Room for the dots, so a mark on the first or last value is not clipped.
  const inset = 3;
  $: x = (i) => (numbers.length <= 1 ? w / 2 : inset + (i * (w - inset * 2)) / (numbers.length - 1));
  $: y = (value) => (high === low ? h / 2 : inset + ((high - value) / (high - low)) * (h - inset * 2));
  $: round = (n) => Number(n.toFixed(2));

  $: runs = numbers.reduce(
    (out, value, i) => {
      if (Number.isFinite(value)) out.at(-1).push([round(x(i)), round(y(value))]);
      else if (out.at(-1).length) out.push([]);
      return out;
    },
    [[]],
  );
  $: lines = runs.filter((points) => points.length > 1);
  $: path = lines.map((points) => points.map(([px, py], k) => `${k ? 'L' : 'M'}${px} ${py}`).join('')).join('');
  $: fill = lines
    .map(
      (points) => `M${points[0][0]} ${h}${points.map(([px, py]) => `L${px} ${py}`).join('')}L${points.at(-1)[0]} ${h}Z`,
    )
    .join('');

  $: lastIndex = numbers.reduce((found, value, i) => (Number.isFinite(value) ? i : found), -1);
  $: marks = (() => {
    const out = new Map();
    runs.filter((points) => points.length === 1).forEach(([point]) => out.set(point.join(), point));
    const at = (i) => [round(x(i)), round(y(numbers[i]))];
    if (dot && lastIndex >= 0) out.set(at(lastIndex).join(), at(lastIndex));
    if (extremes && finite.length > 1 && high !== low) {
      for (const target of [high, low]) {
        const point = at(numbers.indexOf(target));
        out.set(point.join(), point);
      }
    }
    return [...out.values()];
  })();

  $: summary = !finite.length
    ? emptyLabel
    : finite.length === 1
      ? fmt(finite[0])
      : `${fromLabel} ${fmt(finite[0])} ${toLabel} ${fmt(finite.at(-1))}, ${lowLabel} ${fmt(low)}, ${highLabel} ${fmt(high)}`;
</script>

<span
  bind:clientWidth={measuredW}
  bind:clientHeight={measuredH}
  role={label ? 'img' : undefined}
  aria-label={label ? `${label}: ${summary}` : undefined}
  aria-hidden={label ? undefined : 'true'}
  class="inline-block shrink-0 align-middle {className}"
  style="width: {size(width)}; height: {size(height)}; color: {TONES[tone] ?? TONES.accent}"
>
  <svg
    width="100%"
    height="100%"
    viewBox="0 0 {w} {h}"
    class="block overflow-visible"
    aria-hidden="true"
    focusable="false"
  >
    {#if area && fill}
      <path d={fill} fill="currentColor" opacity="0.15" />
    {/if}
    {#if path}
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        vector-effect="non-scaling-stroke"
      />
    {/if}
    {#each marks as [cx, cy] (`${cx},${cy}`)}
      <circle {cx} {cy} r="2" fill="currentColor" />
    {/each}
  </svg>
</span>

/**
 * The maths the charts share: round tick steps, value formatting, the series
 * colours and marker shapes, and arc paths. Internal; the components are the
 * public surface.
 */

/** How many series colours the tokens define before they repeat. */
export const SERIES_COLORS = 6;

/** The colour of the series at `index`, as a CSS value that follows the theme. */
export function seriesColor(index) {
  return `var(--ui-chart-${(index % SERIES_COLORS) + 1})`;
}

/**
 * A second channel besides colour (WCAG 1.4.1): each series also has its own
 * marker shape, so two lines in close hues still tell apart, in a legend too.
 */
export const MARKERS = ['circle', 'square', 'triangle', 'diamond', 'triangle-down', 'cross'];

export function seriesMarker(index) {
  return MARKERS[index % MARKERS.length];
}

/** An SVG path for a marker of radius `r` centred on (x, y). */
export function markerPath(shape, x, y, r) {
  const f = (n) => Number(n.toFixed(2));
  switch (shape) {
    case 'square':
      return `M${f(x - r * 0.85)} ${f(y - r * 0.85)}h${f(r * 1.7)}v${f(r * 1.7)}h${f(-r * 1.7)}Z`;
    case 'triangle':
      return `M${f(x)} ${f(y - r * 1.1)}L${f(x + r)} ${f(y + r * 0.75)}L${f(x - r)} ${f(y + r * 0.75)}Z`;
    case 'triangle-down':
      return `M${f(x)} ${f(y + r * 1.1)}L${f(x + r)} ${f(y - r * 0.75)}L${f(x - r)} ${f(y - r * 0.75)}Z`;
    case 'diamond':
      return `M${f(x)} ${f(y - r * 1.15)}L${f(x + r * 1.15)} ${f(y)}L${f(x)} ${f(y + r * 1.15)}L${f(x - r * 1.15)} ${f(y)}Z`;
    case 'cross': {
      const a = r * 0.4;
      return (
        `M${f(x - a)} ${f(y - r)}h${f(2 * a)}v${f(r - a)}h${f(r - a)}v${f(2 * a)}h${f(a - r)}` +
        `v${f(r - a)}h${f(-2 * a)}v${f(a - r)}h${f(a - r)}v${f(-2 * a)}h${f(r - a)}Z`
      );
    }
    default:
      return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  }
}

/** A step of 1, 2, 2.5 or 5 times a power of ten that splits `span` into about `count` parts. */
export function niceStep(span, count) {
  if (!(span > 0) || !(count > 0)) return 1;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

/**
 * The axis for values from `low` to `high`: rounded ends that hold every value
 * and the ticks between them. A flat line still gets a span, so it is drawn in
 * the middle rather than on an edge.
 */
export function niceScale(low, high, count = 5) {
  let lo = Number.isFinite(low) ? low : 0;
  let hi = Number.isFinite(high) ? high : 1;
  if (lo > hi) [lo, hi] = [hi, lo];
  if (lo === hi) {
    const pad = lo === 0 ? 1 : Math.abs(lo) * 0.5;
    lo -= pad;
    hi += pad;
  }
  const step = niceStep(hi - lo, count);
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const ticks = [];
  for (let value = start; value <= end + step / 2; value += step) {
    // Floating sums drift (0.1 + 0.2); round to the step's precision. A zero
    // reached from below is -0, which a formatter prints with a minus.
    ticks.push(Number(value.toPrecision(12)) || 0);
  }
  return { min: start, max: end, step, ticks };
}

/**
 * The lowest and highest finite value across the series, with zero included
 * unless the host pinned an end: a bar or an area measured from anywhere but
 * zero misstates its size.
 */
export function valueRange(values, { min = null, max = null, zero = true } = {}) {
  const finite = values.filter((value) => Number.isFinite(value));
  let lo = finite.length ? Math.min(...finite) : 0;
  let hi = finite.length ? Math.max(...finite) : 1;
  if (zero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (min !== null && min !== undefined) lo = min;
  if (max !== null && max !== undefined) hi = max;
  return [lo, hi];
}

/** The host's formatter, or the locale's own digits and separators. */
export function makeFormatter(format, locale) {
  if (typeof format === 'function') return (value) => String(format(value));
  let number;
  try {
    number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  } catch {
    number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  }
  return (value) => (Number.isFinite(value) ? number.format(value) : '');
}

/** A rough width in pixels for a label in the kit's 11–12px type. */
export function textWidth(text, size = 11) {
  return String(text ?? '').length * size * 0.62;
}

/** Shortens `text` to about `width` pixels, ending in an ellipsis when cut. */
export function fitText(text, width, size = 11) {
  const value = String(text ?? '');
  const room = Math.floor(width / (size * 0.62));
  if (value.length <= room) return value;
  return room <= 1 ? '…' : `${value.slice(0, room - 1)}…`;
}

/** Shows every `step`-th of `count` labels so no two overlap in `width` pixels. */
export function labelStep(labels, width, size = 11, gap = 12) {
  if (!labels.length || width <= 0) return 1;
  const widest = Math.max(...labels.map((text) => textWidth(text, size))) + gap;
  return Math.max(1, Math.ceil((labels.length * widest) / width));
}

/**
 * A ring segment from `start` to `end`, in radians clockwise from twelve
 * o'clock, between radii `inner` and `outer` around (cx, cy).
 */
export function arcPath(cx, cy, inner, outer, start, end) {
  const f = (n) => Number(n.toFixed(3));
  const sweep = end - start;
  // A whole ring cannot be one arc: its two ends coincide. Two halves draw it.
  if (sweep >= Math.PI * 2 - 1e-6) {
    const half = start + Math.PI;
    return `${arcPath(cx, cy, inner, outer, start, half)}${arcPath(cx, cy, inner, outer, half, start + Math.PI * 2)}`;
  }
  const point = (radius, angle) => [f(cx + radius * Math.sin(angle)), f(cy - radius * Math.cos(angle))];
  const large = sweep > Math.PI ? 1 : 0;
  const [x0, y0] = point(outer, start);
  const [x1, y1] = point(outer, end);
  const [x2, y2] = point(inner, end);
  const [x3, y3] = point(inner, start);
  return (
    `M${x0} ${y0}A${f(outer)} ${f(outer)} 0 ${large} 1 ${x1} ${y1}` +
    `L${x2} ${y2}A${f(inner)} ${f(inner)} 0 ${large} 0 ${x3} ${y3}Z`
  );
}

/**
 * Where a key moves an index among `count` items, or null for a key that does
 * not move. Up and Right go forward, as on a slider.
 */
export function stepIndex(key, index, count) {
  if (count <= 0) return null;
  const page = Math.max(1, Math.round(count / 10));
  const current = index ?? 0;
  const next = {
    ArrowRight: current + 1,
    ArrowUp: current + 1,
    ArrowLeft: current - 1,
    ArrowDown: current - 1,
    PageUp: current + page,
    PageDown: current - page,
    Home: 0,
    End: count - 1,
  }[key];
  if (next === undefined) return null;
  return Math.min(count - 1, Math.max(0, next));
}

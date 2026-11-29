/**
 * Dates and times for the scheduling components. Dates are ISO `YYYY-MM-DD`
 * strings and moments are local `YYYY-MM-DDTHH:mm` strings, read and written in
 * the person's own time zone, so the kit owns no date engine and a host can
 * keep its data as plain strings. Internal; the components are the surface.
 */

const pad = (number) => String(number).padStart(2, '0');

/** A Date for an ISO date or local date-time; null for anything else. */
export function parseMoment(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  const text = String(value ?? '');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(Number(text.slice(0, 4)), Number(text.slice(5, 7)) - 1, Number(text.slice(8, 10)))
    : new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The ISO date of a moment, in local time. */
export function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A local `YYYY-MM-DDTHH:mm`, the form every `change` event carries. */
export function toIsoLocal(date) {
  return `${toIsoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Midnight at the start of a moment's day. */
export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The same wall-clock time `days` later; safe across a daylight-saving change. */
export function addDays(date, days) {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

/** Whole days from `a` to `b`, counted by calendar date, not by 24-hour blocks. */
export function dayDiff(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
}

/** Minutes since midnight. */
export function minuteOfDay(date) {
  return date.getHours() * 60 + date.getMinutes();
}

/** The nearest multiple of `step`. */
export function snap(value, step) {
  return step > 0 ? Math.round(value / step) * step : value;
}

/** ISO dates from `from` to `to`, both included. */
export function dateRange(from, to) {
  const start = parseMoment(from);
  const end = parseMoment(to);
  if (!start || !end) return [];
  const out = [];
  for (let day = startOfDay(start); day <= end && out.length < 3660; day = addDays(day, 1)) out.push(toIsoDate(day));
  return out;
}

/**
 * Columns for events that overlap in time: each event gets a `column` and the
 * `columns` of its cluster, so overlapping ones stand side by side and a lone
 * event takes the full width. Items need numeric `from` and `to`.
 */
export function layoutOverlaps(items) {
  const sorted = [...items].sort((a, b) => a.from - b.from || b.to - a.to);
  const placed = [];
  let cluster = [];
  let clusterEnd = -Infinity;
  const close = () => {
    const columns = Math.max(1, ...cluster.map((item) => item.column + 1));
    for (const item of cluster) item.columns = columns;
    cluster = [];
  };
  for (const item of sorted) {
    if (item.from >= clusterEnd && cluster.length) close();
    const taken = new Set(cluster.filter((other) => other.to > item.from).map((other) => other.column));
    let column = 0;
    while (taken.has(column)) column += 1;
    const entry = { ...item, column, columns: 1 };
    cluster.push(entry);
    placed.push(entry);
    clusterEnd = Math.max(clusterEnd, item.to);
  }
  if (cluster.length) close();
  return placed;
}

/** A formatter that falls back to the default locale on a bad tag. */
export function dateFormat(locale, options) {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return new Intl.DateTimeFormat(undefined, options);
  }
}

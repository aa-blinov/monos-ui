<script context="module">
  const UNITS = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];

  // Halves round away from zero either way, so 36 hours is two days both ago
  // and ahead.
  const roundAway = (value) => Math.sign(value) * Math.round(Math.abs(value)) || 0;

  // The unit and count for an offset in seconds. A count that rounds up to a
  // whole larger unit is said in that unit: 59.8 minutes is "1 hour", never
  // "60 minutes".
  function pick(seconds) {
    let at = UNITS.findIndex(([, size]) => Math.abs(seconds) >= size);
    if (at < 0) at = UNITS.length - 1;
    let value = roundAway(seconds / UNITS[at][1]);
    while (at > 0 && Math.abs(value) >= Math.floor(UNITS[at - 1][1] / UNITS[at][1])) {
      at -= 1;
      value = roundAway(seconds / UNITS[at][1]);
    }
    return { at, unit: UNITS[at][0], size: UNITS[at][1], value };
  }

  /** "3 minutes ago", "in 2 days", "yesterday", in `locale`, from `now`. */
  export function formatRelative(date, now = Date.now(), locale = undefined, options = { numeric: 'auto' }) {
    const time = new Date(date).getTime();
    if (Number.isNaN(time)) return '';
    const { unit, value } = pick((time - now) / 1000);
    return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
  }

  /**
   * Milliseconds until the text for `time` next changes: the moment its count
   * crosses a half unit. Within the first minute it is ten seconds, and never
   * more than a day, which also keeps it inside what setTimeout accepts.
   */
  export function nextChange(time, now = Date.now()) {
    const offset = (time - now) / 1000;
    const age = Math.abs(offset);
    if (age < 60) return 10_000;
    const { at, size } = pick(offset);
    const count = Math.round(age / size);
    // Past moments grow older; future ones come closer, and a coming one also
    // changes when it drops into the smaller unit ("in 1 hour" to "in 59 minutes").
    let boundary = time <= now ? (count + 0.5) * size : (count - 0.5) * size;
    if (time > now && at < UNITS.length - 1) {
      const smaller = UNITS[at + 1][1];
      boundary = Math.max(boundary, (Math.floor(size / smaller) - 0.5) * smaller);
    }
    const wait = Math.abs(boundary - age) * 1000;
    return Math.min(Math.max(wait, 1000), 86_400_000);
  }
</script>

<script>
  /**
   * A moment said relative to now ("2 minutes ago", "yesterday"), in a
   * `<time>` element that carries the exact moment in `datetime` and in its
   * `title`, so the precise date is one hover or one screen-reader query away.
   * It refreshes itself: every ten seconds in the first minute, after that at
   * the moment its text would change; with `live` off it spends no timers.
   */
  import { onDestroy } from 'svelte';

  export let date = new Date();
  export let locale = undefined;
  export let numeric = 'auto';
  export let style = 'long';
  export let live = true;
  export let titleFormat = { dateStyle: 'full', timeStyle: 'short' };

  let className = '';
  export { className as class };

  let now = Date.now();
  let timer = null;

  $: moment = new Date(date);
  $: valid = !Number.isNaN(moment.getTime());
  $: text = valid ? formatRelative(moment, now, locale, { numeric, style }) : '';
  $: exact = valid ? new Intl.DateTimeFormat(locale, titleFormat).format(moment) : '';
  $: schedule(live, moment, now);

  function schedule(enabled, at) {
    clearTimeout(timer);
    if (!enabled || !valid || typeof window === 'undefined') return;
    timer = setTimeout(() => (now = Date.now()), nextChange(at.getTime()));
  }

  onDestroy(() => clearTimeout(timer));
</script>

{#if valid}
  <!-- The phrase takes its direction from its own words, so it stays whole inside text that runs the other way. -->
  <time datetime={moment.toISOString()} title={exact} dir="auto" class={className}>{text}</time>
{/if}

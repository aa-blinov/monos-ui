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

  /** "3 minutes ago", "in 2 days", "yesterday", in `locale`, from `now`. */
  export function formatRelative(date, now = Date.now(), locale = undefined, options = { numeric: 'auto' }) {
    const time = new Date(date).getTime();
    if (Number.isNaN(time)) return '';
    const seconds = Math.round((time - now) / 1000);
    const formatter = new Intl.RelativeTimeFormat(locale, options);
    for (const [unit, size] of UNITS) {
      if (Math.abs(seconds) >= size || unit === 'second') return formatter.format(Math.round(seconds / size), unit);
    }
    return '';
  }
</script>

<script>
  /**
   * A moment said relative to now ("2 minutes ago", "yesterday"), in a
   * `<time>` element that carries the exact moment in `datetime` and in its
   * `title`, so the precise date is one hover or one screen-reader query away.
   * It refreshes itself: every ten seconds in the first minute, every minute
   * within the hour, every hour after that; a page in the background does not
   * spend timers on it when `live` is off.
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
    const age = Math.abs(Date.now() - at.getTime()) / 1000;
    const wait = age < 60 ? 10_000 : age < 3600 ? 60_000 : 3_600_000;
    timer = setTimeout(() => (now = Date.now()), wait);
  }

  onDestroy(() => clearTimeout(timer));
</script>

{#if valid}
  <time datetime={moment.toISOString()} title={exact} class={className}>{text}</time>
{/if}

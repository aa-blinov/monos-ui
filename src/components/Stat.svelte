<script>
  /**
   * One number worth looking at: a label, a value, an optional unit, and how it
   * moved. `delta` is a signed number; `trend` (up, down, flat) follows its sign
   * unless the host sets it. `positive` says which direction is good, so a
   * falling error rate reads green: `up` by default, `down` for costs and bugs.
   *
   * The arrow is decoration. The change is announced in words built from
   * `upWord`, `downWord` and `flatWord` plus `deltaLabel` ("vs last week"), so a
   * screen reader hears "up 12% vs last week" rather than a glyph.
   * `formatDelta` turns the number into text and defaults to a signed value
   * with `deltaUnit` appended.
   *
   * `spark` is an optional array of numbers drawn as a `Sparkline` in the
   * delta's colour, with a gap for a null; it is hidden from assistive tech,
   * since the numbers that matter are already in the text.
   */
  import Sparkline from './Sparkline.svelte';

  export let label = '';
  export let value = '';
  export let unit = '';
  export let delta = null;
  export let deltaUnit = '%';
  export let deltaLabel = '';
  export let trend = undefined;
  export let positive = 'up';
  export let spark = null;
  export let upWord = 'up';
  export let downWord = 'down';
  export let flatWord = 'unchanged';
  export let formatDelta = null;

  let className = '';
  export { className as class };

  $: hasDelta = delta !== null && delta !== undefined && !Number.isNaN(Number(delta));
  $: direction = trend || (!hasDelta ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat');
  $: good = direction === 'flat' ? null : direction === positive;
  $: tone = good === null ? 'text-ink-soft' : good ? 'text-success-text' : 'text-danger-text';
  $: magnitude = hasDelta ? Math.abs(Number(delta)) : 0;
  $: deltaText = !hasDelta
    ? ''
    : formatDelta
      ? formatDelta(Number(delta))
      : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${magnitude}${deltaUnit}`;
  $: spoken = !hasDelta
    ? ''
    : [
        direction === 'up' ? upWord : direction === 'down' ? downWord : flatWord,
        direction === 'flat' ? '' : `${magnitude}${deltaUnit}`,
        deltaLabel,
      ]
        .filter(Boolean)
        .join(' ');

  $: hasSpark = Array.isArray(spark) && spark.length > 1;
</script>

<div class="rounded-ui border border-line bg-surface p-4 {className}">
  <p class="text-xs uppercase tracking-widest text-ink-soft">{label}</p>
  <div class="mt-2 flex items-end justify-between gap-3">
    <p class="min-w-0 text-2xl font-bold tabular-nums tracking-tight text-ink">
      {value}{#if unit}<span class="ms-1 text-sm font-normal text-ink-soft">{unit}</span>{/if}
    </p>
    {#if hasSpark}
      <span class="flex h-6 w-20 shrink-0 {tone}">
        <Sparkline values={spark} tone="current" width={80} height={24} />
      </span>
    {/if}
  </div>
  {#if hasDelta}
    <p class="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs">
      <span class="inline-flex items-center gap-1 tabular-nums {tone}" aria-hidden="true">
        <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none">
          {#if direction === 'up'}
            <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          {:else if direction === 'down'}
            <path d="M7 7l10 10M17 9v8H9" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          {:else}
            <path d="M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          {/if}
        </svg>
        <!-- Isolated: "+6%" has no letters, so right-to-left text would move its sign to the end. -->
        <bdi>{deltaText}</bdi>
      </span>
      {#if deltaLabel}
        <span class="text-ink-faint" aria-hidden="true">{deltaLabel}</span>
      {/if}
      <span class="sr-only">{spoken}</span>
    </p>
  {/if}
</div>

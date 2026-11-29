<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A range with two thumbs: a price band, a span of dates, a size from–to.
   * It is the WAI-ARIA multi-thumb slider: two real range inputs over one
   * track, each named (`minLabel`, `maxLabel`) and read with `format`, so the
   * browser's keys work (arrows, Page, Home, End) and a touch screen reader
   * adjusts each thumb on its own. The thumbs never cross; `minDistance` keeps
   * them apart.
   *
   * `value` is `[low, high]` and bindable. With `name`, the two values are sent
   * with a form as `<name>-min` and `<name>-max`.
   */
  import { createEventDispatcher } from 'svelte';

  export let value = [0, 100];
  export let min = 0;
  export let max = 100;
  export let step = 1;
  export let minDistance = 0;
  export let label = '';
  export let minLabel = 'Minimum';
  export let maxLabel = 'Maximum';
  export let hint = '';
  export let format = (number) => String(number);
  export let name = '';
  export let disabled = false;
  export let id = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-range-slider-${++counter}`;
  $: fieldId = id || fallbackId;

  $: low = Math.max(min, Math.min(value?.[0] ?? min, max));
  $: high = Math.max(low, Math.min(value?.[1] ?? max, max));
  $: span = max - min || 1;
  $: from = ((low - min) / span) * 100;
  $: to = ((high - min) / span) * 100;
  // Two thumbs on one spot: the one that can still move has to be on top, or
  // both at the maximum would leave the low thumb unreachable by pointer.
  $: lowOnTop = from > 50;

  function setLow(event) {
    const next = Math.max(min, Math.min(Number(event.currentTarget.value), high - minDistance));
    event.currentTarget.value = String(next);
    value = [next, high];
    dispatch('input', value);
  }

  function setHigh(event) {
    const next = Math.min(max, Math.max(Number(event.currentTarget.value), low + minDistance));
    event.currentTarget.value = String(next);
    value = [low, next];
    dispatch('input', value);
  }
</script>

<div class={className} role="group" aria-labelledby={label ? `${fieldId}-label` : undefined}>
  {#if label}
    <div class="flex items-baseline justify-between gap-4">
      <p id="{fieldId}-label" class="text-xs uppercase tracking-widest text-ink-soft">{label}</p>
      <span class="text-xs tabular-nums text-ink-soft" aria-hidden="true">{format(low)} – {format(high)}</span>
    </div>
  {/if}
  <div class="ui-range relative mt-1 h-6 touch:h-11 max-sm:h-11" style="--ui-range-from: {from}%; --ui-range-to: {to}%">
    <span
      class="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-ui bg-surface-2"
      aria-hidden="true"
    ></span>
    <span
      class="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-ui bg-ink forced-colors:bg-[Highlight]"
      style="inset-inline-start: {from}%; inset-inline-end: {100 - to}%"
      aria-hidden="true"
    ></span>
    <input
      type="range"
      {min}
      {max}
      {step}
      value={low}
      {disabled}
      name={name ? `${name}-min` : undefined}
      aria-label={minLabel}
      aria-valuetext={format(low)}
      aria-describedby={hint ? `${fieldId}-hint` : undefined}
      class="ui-range-input"
      style="z-index: {lowOnTop ? 2 : 1}"
      on:input={setLow}
      on:change={() => dispatch('change', value)}
    />
    <input
      type="range"
      {min}
      {max}
      {step}
      value={high}
      {disabled}
      name={name ? `${name}-max` : undefined}
      aria-label={maxLabel}
      aria-valuetext={format(high)}
      aria-describedby={hint ? `${fieldId}-hint` : undefined}
      class="ui-range-input"
      on:input={setHigh}
      on:change={() => dispatch('change', value)}
    />
  </div>
  {#if hint}
    <p id="{fieldId}-hint" class="mt-1 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

<style>
  /* Two inputs share one track: they ignore the pointer except on their thumbs,
     so either thumb can be grabbed where they overlap the line. */
  .ui-range-input {
    -webkit-appearance: none;
    appearance: none;
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    background: transparent;
    pointer-events: none;
  }
  .ui-range-input::-webkit-slider-runnable-track {
    background: transparent;
    height: 100%;
  }
  .ui-range-input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    pointer-events: auto;
    height: 18px;
    width: 18px;
    margin-top: calc((var(--ui-range-track, 24px) - 18px) / 2);
    border: 2px solid var(--ui-bg);
    border-radius: 9999px;
    background: var(--ui-ink);
    cursor: grab;
  }
  .ui-range-input::-moz-range-thumb {
    pointer-events: auto;
    height: 18px;
    width: 18px;
    border: 2px solid var(--ui-bg);
    border-radius: 9999px;
    background: var(--ui-ink);
    cursor: grab;
  }
  .ui-range-input::-moz-range-track {
    background: transparent;
  }
  .ui-range-input:focus-visible::-webkit-slider-thumb {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
  }
  .ui-range-input:focus-visible::-moz-range-thumb {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
  }
  .ui-range-input:disabled::-webkit-slider-thumb {
    cursor: not-allowed;
    opacity: 0.4;
  }
  @media (pointer: coarse) {
    .ui-range {
      --ui-range-track: 44px;
    }
    .ui-range-input::-webkit-slider-thumb {
      height: 26px;
      width: 26px;
      margin-top: 9px;
    }
    .ui-range-input::-moz-range-thumb {
      height: 26px;
      width: 26px;
    }
  }
  @media (forced-colors: active) {
    .ui-range-input::-webkit-slider-thumb {
      background: Highlight;
      border-color: Canvas;
    }
    .ui-range-input::-moz-range-thumb {
      background: Highlight;
      border-color: Canvas;
    }
  }
</style>

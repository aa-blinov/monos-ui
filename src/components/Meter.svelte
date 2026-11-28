<script>
  /**
   * How full something is: storage used, a quota, a battery, words against a
   * limit. It is a WAI-ARIA meter, not a progress bar: the value is a level,
   * not a task moving toward its end.
   *
   * `low`, `high` and `optimum` work as on the native `<meter>`: a value in the
   * good band reads as success, in the next band as warning, in the far band as
   * danger. `valueText(value, max)` is what a screen reader hears ("7.2 GB of
   * 10 GB"); the same words are shown unless `showValue` is off.
   */
  export let value = 0;
  export let min = 0;
  export let max = 100;
  export let low = undefined;
  export let high = undefined;
  export let optimum = undefined;
  export let label = '';
  export let valueText = (current, total) => `${current} of ${total}`;
  export let showValue = true;
  export let size = 'md';

  let className = '';
  export { className as class };

  $: clamped = Math.max(min, Math.min(value, max));
  $: percent = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  $: lowAt = low ?? min;
  $: highAt = high ?? max;
  $: best = optimum ?? (lowAt + highAt) / 2;
  $: band = (number) => (number < lowAt ? 'low' : number > highAt ? 'high' : 'middle');
  // The native <meter> rule: the optimum's band is good, the bands next to it
  // are a warning, the band across from it is a problem.
  $: tone = (() => {
    const at = band(clamped);
    const good = band(best);
    if (at === good) return 'success';
    if (good === 'middle' || at === 'middle') return 'warning';
    return 'danger';
  })();
  $: hasBands = low !== undefined || high !== undefined || optimum !== undefined;
  $: fill = hasBands ? { success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger' }[tone] : 'bg-ink';
  $: heights = { sm: 'h-1', md: 'h-1.5', lg: 'h-2.5' };
  $: spoken = valueText(clamped, max);
</script>

<div class={className}>
  {#if label || showValue}
    <div class="mb-1.5 flex items-baseline justify-between gap-4 text-xs">
      {#if label}<span class="uppercase tracking-widest text-ink-soft">{label}</span>{/if}
      {#if showValue}<span class="tabular-nums text-ink-soft" aria-hidden="true">{spoken}</span>{/if}
    </div>
  {/if}
  <div
    role="meter"
    aria-label={label || undefined}
    aria-valuenow={clamped}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuetext={spoken}
    class="relative w-full overflow-hidden rounded-ui bg-surface-2 forced-colors:border forced-colors:border-[CanvasText] {heights[
      size
    ] || heights.md}"
  >
    <span
      class="block h-full rounded-ui transition-[width] duration-base {fill} forced-colors:bg-[Highlight]"
      style="width: {percent}%"
    ></span>
  </div>
</div>

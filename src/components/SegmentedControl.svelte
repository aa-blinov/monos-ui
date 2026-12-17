<script>
  /**
   * A row of choices where one is pressed. It is a group of buttons, not a
   * tablist: choosing changes a setting, not a page.
   *
   * `variant="pill"` draws the sign-in switch: a full pill track on the
   * second surface with the pressed segment filled ink. `wrap` lets long
   * labels wrap and the segments shrink to the width they are given, so a
   * row that does not fit wraps its words instead of pushing the page
   * sideways; pair it with `full` to share the width equally.
   */
  import { createEventDispatcher } from 'svelte';
  import { createIndicator } from '../motion.js';

  export let options = [];
  export let value = '';
  export let label = '';
  export let size = 'md';
  export let full = false;
  export let disabled = false;
  export let variant = 'line';
  export let wrap = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const { send, receive } = createIndicator();

  const sizes = {
    sm: 'px-2.5 text-whisper',
    md: 'px-3 text-xs',
    lg: 'px-3.5 text-xs',
  };
  const heights = {
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-11',
  };
  const minHeights = {
    sm: 'min-h-7',
    md: 'min-h-9',
    lg: 'min-h-11',
  };

  $: pill = variant === 'pill';

  function pick(option) {
    if (disabled || option.disabled || option.value === value) return;
    value = option.value;
    dispatch('change', { value: option.value, option });
  }
</script>

<div
  class="inline-flex border p-0.5 {pill
    ? 'rounded-full border-line bg-surface-2'
    : 'rounded-ui border-line-control bg-surface'} {wrap
    ? `max-w-full ${minHeights[size] || minHeights.md} touch:min-h-11`
    : `${heights[size] || heights.md} max-sm:h-11 touch:h-11`} {full ? 'w-full' : ''} {className}"
  role="group"
  aria-label={label || undefined}
>
  {#each options as option}
    <button
      type="button"
      aria-pressed={value === option.value}
      disabled={disabled || option.disabled}
      class="relative inline-flex min-w-0 items-center justify-center transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] disabled:cursor-not-allowed disabled:opacity-30 {wrap
        ? ''
        : 'h-full'} {pill ? 'rounded-full' : 'rounded-[calc(var(--ui-radius)-2px)]'} {wrap
        ? 'whitespace-normal break-words text-center leading-tight py-1'
        : 'whitespace-nowrap uppercase tracking-widest'} {full ? 'flex-1' : ''} {sizes[size] || sizes.md} {value ===
      option.value
        ? pill
          ? 'font-bold text-canvas'
          : 'font-bold text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
        : 'text-ink-soft hover:text-ink'}"
      on:click={() => pick(option)}
    >
      {#if value === option.value}
        <span
          class="absolute inset-0 {pill
            ? 'rounded-full bg-ink'
            : 'rounded-[calc(var(--ui-radius)-2px)] bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_45%,transparent)]'}"
          in:receive={{ key: 'marker' }}
          out:send={{ key: 'marker' }}
          aria-hidden="true"
        ></span>
      {/if}
      <span class="relative">{option.label ?? option.value}</span>
    </button>
  {/each}
</div>

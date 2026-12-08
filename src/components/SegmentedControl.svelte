<script>
  /**
   * A row of choices where one is pressed. It is a group of buttons, not a
   * tablist: choosing changes a setting, not a page.
   */
  import { createEventDispatcher } from 'svelte';
  import { createIndicator } from '../motion.js';

  export let options = [];
  export let value = '';
  export let label = '';
  export let size = 'md';
  export let full = false;
  export let disabled = false;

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

  function pick(option) {
    if (disabled || option.disabled || option.value === value) return;
    value = option.value;
    dispatch('change', { value: option.value, option });
  }
</script>

<div
  class="inline-flex rounded-ui border border-line-control bg-surface p-0.5 {heights[size] ||
    heights.md} max-sm:h-11 touch:h-11 {full ? 'w-full' : ''} {className}"
  role="group"
  aria-label={label || undefined}
>
  {#each options as option}
    <button
      type="button"
      aria-pressed={value === option.value}
      disabled={disabled || option.disabled}
      class="relative inline-flex h-full min-w-0 items-center justify-center rounded-ui whitespace-nowrap uppercase tracking-widest transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30 {full
        ? 'flex-1'
        : ''} {sizes[size] || sizes.md} {value === option.value
        ? 'font-bold text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
        : 'text-ink-soft hover:text-ink'}"
      on:click={() => pick(option)}
    >
      {#if value === option.value}
        <span
          class="absolute inset-0 rounded-ui bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_45%,transparent)]"
          in:receive={{ key: 'marker' }}
          out:send={{ key: 'marker' }}
          aria-hidden="true"
        ></span>
      {/if}
      <span class="relative">{option.label ?? option.value}</span>
    </button>
  {/each}
</div>

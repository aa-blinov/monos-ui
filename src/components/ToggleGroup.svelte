<script>
  /**
   * A set of toggles that belong together: text alignment (one at a time) or
   * bold, italic and underline (any of them). It is a WAI-ARIA toolbar-style
   * group with one tab stop; Left/Right (or Up/Down when vertical) move between
   * the buttons, Home/End jump, Space or Enter presses.
   *
   * Options: `{ value, label, icon?, disabled? }`. With `iconOnly` the label is
   * the button's name and tooltip, and the icon is drawn alone.
   *
   * type: single (value is a string, '' when nothing is pressed and
   *       `allowEmpty` is on) | multiple (value is an array)
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { tooltip } from '../tooltip.js';
  import { logicalKey } from '../floating.js';

  export let options = [];
  export let value = undefined;
  export let type = 'single';
  export let allowEmpty = false;
  export let label = '';
  export let iconOnly = false;
  export let size = 'md';
  export let orientation = 'horizontal';
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let root;
  let focusIndex = 0;

  $: multiple = type === 'multiple';
  $: if (value === undefined) value = multiple ? [] : '';
  $: selectedSet = new Set(multiple ? value || [] : value ? [value] : []);
  $: {
    const first = options.findIndex((option) => selectedSet.has(option.value) && !option.disabled);
    if (!options[focusIndex] || options[focusIndex].disabled) focusIndex = first >= 0 ? first : firstEnabled(0, 1);
  }

  const heights = { sm: 'h-7', md: 'h-9', lg: 'h-11' };
  const squares = { sm: 'w-6', md: 'w-8', lg: 'w-10' };

  function firstEnabled(start, direction) {
    for (let step = 0; step < options.length; step += 1) {
      const index = (start + step * direction + options.length) % options.length;
      if (!options[index]?.disabled) return index;
    }
    return 0;
  }

  function press(option, index) {
    if (disabled || option.disabled) return;
    focusIndex = index;
    if (multiple) {
      value = selectedSet.has(option.value) ? value.filter((item) => item !== option.value) : [...value, option.value];
    } else if (value === option.value) {
      if (!allowEmpty) return;
      value = '';
    } else {
      value = option.value;
    }
    dispatch('change', { value, option });
  }

  async function focusAt(index) {
    focusIndex = index;
    await tick();
    root?.querySelectorAll('button')[index]?.focus();
  }

  function onKeydown(event) {
    const vertical = orientation === 'vertical';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    if (logicalKey(event) === next) void focusAt(firstEnabled(focusIndex + 1, 1));
    else if (logicalKey(event) === previous) void focusAt(firstEnabled(focusIndex - 1, -1));
    else if (event.key === 'Home') void focusAt(firstEnabled(0, 1));
    else if (event.key === 'End') void focusAt(firstEnabled(options.length - 1, -1));
    else return;
    event.preventDefault();
  }
</script>

<!-- The arrow keys come up from the buttons; the group only routes them. -->
<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div
  bind:this={root}
  role="group"
  aria-label={label || undefined}
  class="inline-flex gap-0.5 rounded-ui border border-line-control bg-canvas p-0.5 {orientation === 'vertical'
    ? 'flex-col'
    : 'flex-row'} {className}"
  on:keydown={onKeydown}
>
  {#each options as option, index (option.value)}
    {@const on = selectedSet.has(option.value)}
    <button
      type="button"
      tabindex={index === focusIndex ? 0 : -1}
      aria-pressed={on ? 'true' : 'false'}
      aria-label={iconOnly ? option.label : undefined}
      disabled={disabled || option.disabled}
      use:tooltip={iconOnly ? option.label : ''}
      class="inline-flex items-center justify-center gap-1.5 rounded-ui text-xs transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30 max-sm:h-10 touch:h-10 {heights[
        size
      ] || heights.md} {iconOnly ? `${squares[size] || squares.md} max-sm:w-10 touch:w-10` : 'px-3'} {on
        ? `bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] text-accent-text shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_45%,transparent)] ${iconOnly ? 'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]' : 'forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'}`
        : 'text-ink-soft hover:bg-surface hover:text-ink'}"
      on:click={() => press(option, index)}
      on:focus={() => (focusIndex = index)}
    >
      {#if option.icon}
        <svelte:component this={option.icon} size={16} strokeWidth={on ? 2 : 1.7} aria-hidden="true" />
      {/if}
      {#if !iconOnly}<span>{option.label}</span>{/if}
    </button>
  {/each}
</div>

<script>
  /**
   * A button that stays pressed: bold in an editor toolbar, a pinned filter, a
   * visible sidebar. `pressed` is bindable and is exposed as `aria-pressed`, so
   * a screen reader says "toggle button, pressed" and the name never changes.
   *
   * With `label` and an icon in the slot and no text, the button is icon-only
   * and the label becomes its accessible name and tooltip.
   *
   * variant: ghost | outline
   * size:    sm | md | lg
   */
  import { createEventDispatcher } from 'svelte';
  import { tooltip } from '../tooltip.js';

  export let pressed = false;
  export let label = '';
  export let iconOnly = false;
  export let tooltipText = undefined;
  export let variant = 'ghost';
  export let size = 'md';
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  const heights = { sm: 'h-7', md: 'h-9', lg: 'h-11' };
  const squares = { sm: 'w-7', md: 'w-9', lg: 'w-11' };

  $: tip = tooltipText === undefined ? (iconOnly ? label : '') : tooltipText;

  function toggle() {
    if (disabled) return;
    pressed = !pressed;
    dispatch('change', pressed);
  }
</script>

<button
  type="button"
  aria-pressed={pressed ? 'true' : 'false'}
  aria-label={iconOnly ? label : undefined}
  {disabled}
  use:tooltip={tip}
  class="inline-flex items-center justify-center gap-2 rounded-ui text-sm transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30 max-sm:h-11 touch:h-11 {heights[
    size
  ] || heights.md} {iconOnly ? `${squares[size] || squares.md} max-sm:w-11 touch:w-11` : 'px-3'} {variant === 'outline'
    ? 'border'
    : ''} {pressed
    ? `bg-surface-2 text-ink ${iconOnly ? 'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]' : 'forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'} ${variant === 'outline' ? 'border-ink-soft' : 'shadow-[inset_0_0_0_1px_var(--ui-line-control)]'}`
    : `text-ink-soft hover:bg-surface hover:text-ink ${variant === 'outline' ? 'border-line-control hover:border-ink-faint' : ''}`} {className}"
  on:click={toggle}
  {...$$restProps}
>
  <slot />
  {#if !iconOnly && label && !$$slots.default}{label}{/if}
</button>

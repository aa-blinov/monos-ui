<script>
  import { createEventDispatcher } from 'svelte';

  /** A switch: the whole row is the control, the label is its accessible name. */
  export let checked = false;
  export let disabled = false;
  export let name = '';
  export let formValue = 'on';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  function toggle() {
    if (disabled) return;
    checked = !checked;
    dispatch('change', checked);
  }
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  {disabled}
  class="group inline-flex min-h-6 items-center gap-2.5 text-start max-sm:min-h-11 touch:min-h-11 {disabled
    ? 'cursor-not-allowed opacity-50'
    : 'cursor-pointer'} {className}"
  on:click={toggle}
  on:focus
  on:blur
  {...$$restProps}
>
  <span
    class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-ui border border-line-control transition-colors duration-fast {checked
      ? 'border-accent-text bg-accent-text forced-colors:border-[Highlight] forced-colors:bg-[Highlight]'
      : 'bg-surface-2'}"
  >
    <span
      class="inline-block h-4 w-4 rounded-ui shadow-rest transition-[transform,background-color] duration-fast {checked
        ? 'translate-x-4 bg-canvas rtl:-translate-x-4 forced-colors:bg-[HighlightText]'
        : 'translate-x-0.5 bg-ink-soft rtl:-translate-x-0.5 forced-colors:bg-[CanvasText]'}"
    ></span>
  </span>
  <span class="text-xs text-ink-soft transition-colors duration-fast group-hover:text-ink"><slot /></span>
</button>

<!-- A hidden field carries the value into a native form and SvelteKit form actions,
     which never see the custom control itself. -->
{#if name && checked}<input type="hidden" {name} value={formValue} {disabled} />{/if}

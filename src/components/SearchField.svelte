<script>
  /**
   * The one search box: a pill, a magnifier inside on the left, a clear button
   * on the right. Esc clears first; a second Esc reaches the page.
   */
  import { createEventDispatcher } from 'svelte';

  export let value = '';
  export let placeholder = 'Search';
  export let label = 'Search';
  export let clearLabel = 'Clear';
  export let size = 'md';
  export let disabled = false;
  export let clearOnEscape = true;
  export let clearable = true;
  export let inputEl = null;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  const sizes = {
    sm: 'h-7 ps-8 pe-8 text-xs',
    md: 'h-9 ps-10 pe-9 text-sm',
    lg: 'h-11 ps-11 pe-10 text-sm',
  };

  function clear() {
    value = '';
    dispatch('clear');
  }

  function onInput(event) {
    value = event.currentTarget.value;
    dispatch('input', event);
  }

  function onKeydown(event) {
    if (clearOnEscape && event.key === 'Escape' && value) {
      event.preventDefault();
      clear();
      return;
    }
    dispatch('keydown', event);
  }
</script>

<div class="relative {className}">
  <svg
    class="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7" />
    <path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
  </svg>
  <input
    bind:this={inputEl}
    type="search"
    {placeholder}
    {disabled}
    {value}
    aria-label={label}
    class="w-full rounded-ui border border-line-control bg-surface text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)] disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-search-cancel-button]:hidden {sizes[
      size
    ] || sizes.md} max-sm:h-11 touch:h-11"
    on:input={onInput}
    on:keydown={onKeydown}
    on:focus={(event) => dispatch('focus', event)}
    on:blur={(event) => dispatch('blur', event)}
    {...$$restProps}
  />
  {#if $$slots.trailing}
    <div class="absolute end-9 top-1/2 flex -translate-y-1/2 items-center gap-1">
      <slot name="trailing" />
    </div>
  {/if}
  {#if clearable && value}
    <button
      type="button"
      aria-label={clearLabel}
      class="absolute end-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-ui text-ink-soft transition-colors duration-fast hover:text-ink"
      on:click={clear}
    >
      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>
  {/if}
</div>

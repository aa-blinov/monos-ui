<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A choice of variant: a colour, a size, a material. `options` is
   * `{ value, label, swatch?, available? }[]`. With swatches the options are
   * colour chips, filled from the host's `swatch` (any CSS colour); otherwise
   * they are text chips. The kit holds no colour of its own here: the swatch is
   * the product's data.
   *
   * kind: auto | swatch | text
   *
   * It is a WAI-ARIA radiogroup with one tab stop. The arrows move between
   * options in the reading direction and choose as they go, Home and End go to
   * the ends, Space or Enter choose. An option with `available: false` is
   * struck through and stays reachable, so a person can find out it is sold
   * out; it is `aria-disabled`, says `unavailableLabel`, and cannot be chosen.
   *
   * The group's `label` is shown with the chosen option's name after it
   * ("Colour: Moss") unless `showSelected` is off. `name` sends the value with
   * a form. On a touch screen each chip grows to a finger's size.
   *
   * size: sm | md
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { logicalKey } from '../floating.js';

  export let options = [];
  export let value = '';
  export let label = '';
  export let kind = 'auto';
  export let name = '';
  export let size = 'md';
  export let disabled = false;
  export let showSelected = true;
  export let unavailableLabel = 'unavailable';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const labelId = `ui-variant-label-${uid}`;

  let group;

  $: swatches = kind === 'swatch' || (kind === 'auto' && options.some((option) => option.swatch));
  $: selectedIndex = options.findIndex((option) => option.value === value);
  $: selected = selectedIndex >= 0 ? options[selectedIndex] : null;
  $: firstAvailable = Math.max(
    0,
    options.findIndex((option) => option.available !== false),
  );
  // The one tab stop: the chosen option, or the first that can be chosen.
  $: stop = selectedIndex >= 0 ? selectedIndex : firstAvailable;

  const available = (option) => option.available !== false;

  function choose(index) {
    const option = options[index];
    if (disabled || !option || !available(option) || option.value === value) return;
    value = option.value;
    dispatch('change', value);
  }

  async function focusAt(index) {
    await tick();
    group?.querySelectorAll('[role="radio"]')[index]?.focus();
  }

  function onKeydown(event, index) {
    if (disabled) return;
    const count = options.length;
    const key = logicalKey(event);
    let next = null;
    if (key === 'ArrowRight' || key === 'ArrowDown') next = (index + 1) % count;
    else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (index - 1 + count) % count;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = count - 1;
    else if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      choose(index);
      return;
    }
    if (next === null) return;
    event.preventDefault();
    choose(next);
    focusAt(next);
  }

  const swatchSizes = { sm: 'h-6 w-6', md: 'h-8 w-8' };
  const chipSizes = { sm: 'h-7 min-w-8 px-2 text-xs', md: 'h-9 min-w-10 px-3 text-sm' };
</script>

<div class={className}>
  {#if label}
    <p class="mb-2 text-xs uppercase tracking-widest text-ink-soft">
      <span id={labelId}>{label}</span>{#if showSelected && selected}<span aria-hidden="true"
          >: <span class="normal-case tracking-normal text-ink">{selected.label ?? selected.value}</span></span
        >{/if}
    </p>
  {/if}
  <div
    bind:this={group}
    role="radiogroup"
    aria-labelledby={label ? labelId : undefined}
    aria-disabled={disabled ? 'true' : undefined}
    class="flex flex-wrap {swatches ? 'gap-2.5' : 'gap-2'}"
  >
    {#each options as option, index (option.value)}
      {@const off = !available(option)}
      <button
        type="button"
        role="radio"
        aria-checked={option.value === value ? 'true' : 'false'}
        aria-disabled={off || disabled ? 'true' : undefined}
        aria-label={swatches ? `${option.label ?? option.value}${off ? `, ${unavailableLabel}` : ''}` : undefined}
        tabindex={index === stop ? 0 : -1}
        class="relative inline-flex shrink-0 items-center justify-center outline-none transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {disabled
          ? 'cursor-not-allowed opacity-50'
          : off
            ? 'cursor-not-allowed'
            : 'cursor-pointer'} {swatches
          ? `rounded-full p-0.5 max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11 ${option.value === value ? 'ring-2 ring-ink' : 'ring-1 ring-transparent hover:ring-line-strong'}`
          : `rounded-ui border max-sm:h-11 touch:h-11 ${chipSizes[size] || chipSizes.md} ${
              option.value === value
                ? 'border-ink bg-ink text-canvas'
                : off
                  ? 'border-dashed border-line-control text-ink-faint line-through'
                  : 'border-line-control text-ink hover:border-ink'
            }`}"
        on:click={() => choose(index)}
        on:keydown={(event) => onKeydown(event, index)}
      >
        {#if swatches}
          <span class="relative block overflow-hidden rounded-full {swatchSizes[size] || swatchSizes.md}">
            <span
              class="absolute inset-0 {off ? 'opacity-40' : ''}"
              style:background={option.swatch || 'var(--ui-surface-2)'}
            ></span>
            <!-- A hairline inside the edge, so a swatch the colour of the page still shows. -->
            <span class="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_var(--ui-line-strong)]"></span>
            {#if off}
              <!-- The strike says "sold out" without colour, on any swatch. -->
              <svg class="absolute inset-0 h-full w-full text-ink" viewBox="0 0 32 32" aria-hidden="true">
                <path d="M4 28 28 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            {/if}
          </span>
        {:else}
          <span>{option.label ?? option.value}</span>
          {#if off}<span class="sr-only">, {unavailableLabel}</span>{/if}
        {/if}
      </button>
    {/each}
  </div>
  {#if name}<input type="hidden" {name} {value} {disabled} />{/if}
</div>

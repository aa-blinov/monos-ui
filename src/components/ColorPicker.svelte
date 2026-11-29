<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A colour chosen from a row of swatches. The host supplies every colour:
   * `swatches` is `[{ value, label }]` where `value` is any CSS colour string,
   * a token such as `var(--ui-accent)` as easily as a literal. The kit itself
   * holds none. `value` is bindable and is exactly the string of the chosen
   * swatch, so the host gets back what it gave.
   *
   * The swatches are a WAI-ARIA radiogroup with one tab stop: the arrow keys
   * move and choose, Home/End jump to the ends, Space or Enter choose. Each
   * swatch is named by its `label`, never by its colour alone.
   *
   * With `allowCustom` a button after the group opens the kit's own colour
   * panel in a popover (a saturation/brightness square, a hue strip, a hex
   * field and an eyedropper where the browser has one), drawn in the theme
   * instead of the browser's dialog. It is a button, not a radio, because
   * pressing it opens a panel rather than choosing. Once a
   * custom colour exists it joins the group as one more radio, named
   * `customLabel`, so it can be chosen again like any swatch. `pickLabel` names
   * the button. Every choice dispatches `change` with `{ value, label, option }`.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import ColorPanel from './internal/ColorPanel.svelte';
  import Popover from './Popover.svelte';
  import { logicalKey } from '../floating.js';

  export let value = '';
  export let swatches = [];
  export let label = '';
  export let allowCustom = false;
  export let customLabel = 'Custom';
  export let pickLabel = 'Pick a custom colour';
  export let saturationLabel = 'Saturation';
  export let brightnessLabel = 'Brightness';
  export let areaValueText = (saturation, brightness, hex) =>
    `saturation ${saturation}%, brightness ${brightness}%, ${hex}`;
  export let hueLabel = 'Hue';
  export let hexLabel = 'Hex';
  export let eyedropperLabel = 'Pick a colour from the screen';
  export let showName = true;
  export let disabled = false;
  export let name = '';
  export let size = 'md';
  export let id = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-color-${++counter}`;
  $: fieldId = id || fallbackId;

  let root;
  let customValue = '';
  let panelOpen = false;
  let panelValue = '';

  const sizes = { sm: 'h-6 w-6', md: 'h-8 w-8', lg: 'h-10 w-10' };

  $: isCustom = Boolean(value) && !swatches.some((swatch) => swatch.value === value);
  $: if (isCustom) customValue = value;
  $: options = [
    ...swatches.map((swatch) => ({ ...swatch, custom: false })),
    ...(allowCustom && customValue ? [{ value: customValue, label: customLabel, custom: true }] : []),
  ];
  $: checkedIndex = options.findIndex((option) => (option.custom ? isCustom : option.value === value));
  $: focusIndex = checkedIndex >= 0 ? checkedIndex : 0;
  $: chosenName = checkedIndex >= 0 ? options[checkedIndex].label : '';
  // The panel starts from the custom colour, or from the chosen swatch when that is already a hex.
  $: if (panelOpen && !panelValue) panelValue = customValue || (/^#[0-9a-f]{6}$/i.test(value) ? value : '');
  $: if (!panelOpen) panelValue = '';

  function choose(option) {
    if (disabled || !option.value || option.value === value) return;
    value = option.value;
    dispatch('change', { value: option.value, label: option.label, option });
  }

  function activate(option) {
    choose(option);
  }

  async function move(index) {
    const next = (index + options.length) % options.length;
    choose(options[next]);
    focusIndex = next;
    await tick();
    root?.querySelectorAll('[role="radio"]')[next]?.focus();
  }

  function onKeydown(event, index) {
    const key = logicalKey(event);
    if (key === 'ArrowRight' || key === 'ArrowDown') void move(index + 1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') void move(index - 1);
    else if (key === 'Home') void move(0);
    else if (key === 'End') void move(options.length - 1);
    else if (key === ' ' || key === 'Enter') activate(options[index]);
    else return;
    event.preventDefault();
  }

  function onPanelInput(event) {
    customValue = event.detail;
  }

  function onPanelChange(event) {
    customValue = event.detail;
    choose({ value: event.detail, label: customLabel, custom: true });
  }
</script>

<div class={className}>
  {#if label}
    <div class="mb-1.5 flex items-baseline justify-between gap-4">
      <p id="{fieldId}-label" class="text-xs uppercase tracking-widest text-ink-soft">{label}</p>
      {#if showName && chosenName}
        <span class="text-xs text-ink-faint" aria-hidden="true">{chosenName}</span>
      {/if}
    </div>
  {/if}
  <div class="flex flex-wrap items-center gap-2">
    <div
      bind:this={root}
      role="radiogroup"
      aria-labelledby={label ? `${fieldId}-label` : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      class="inline-flex flex-wrap gap-2 {disabled ? 'cursor-not-allowed opacity-50' : ''}"
    >
      {#each options as option, index}
        {@const checked = index === checkedIndex}
        <button
          type="button"
          role="radio"
          aria-checked={checked ? 'true' : 'false'}
          aria-label={option.label}
          tabindex={index === focusIndex ? 0 : -1}
          {disabled}
          class="relative inline-flex shrink-0 items-center justify-center rounded-ui border border-line-control outline-none forced-colors:[forced-color-adjust:none] ring-offset-2 ring-offset-canvas transition-shadow duration-fast focus-visible:ring-2 focus-visible:ring-[var(--ui-focus)] disabled:cursor-not-allowed max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11 {sizes[
            size
          ] || sizes.md} {checked
            ? 'ring-2 ring-ink forced-colors:outline forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]'
            : ''}"
          style={option.value ? `background: ${option.value}` : undefined}
          on:click={() => activate(option)}
          on:keydown={(event) => onKeydown(event, index)}
        ></button>
      {/each}
    </div>
    {#if allowCustom}
      <Popover bind:open={panelOpen} label={pickLabel} width="sm" focusOnOpen>
        <svelte:fragment slot="trigger" let:toggle let:triggerProps>
          <button
            type="button"
            aria-label={pickLabel}
            {...triggerProps}
            {disabled}
            class="inline-flex shrink-0 items-center justify-center rounded-ui border border-dashed border-line-control bg-surface text-ink-soft outline-none ring-offset-2 ring-offset-canvas transition-colors duration-fast hover:border-ink-faint hover:text-ink focus-visible:ring-2 focus-visible:ring-[var(--ui-focus)] disabled:cursor-not-allowed max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11 {sizes[
              size
            ] || sizes.md}"
            on:click={toggle}
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            </svg>
          </button>
        </svelte:fragment>
        <ColorPanel
          value={panelValue}
          {saturationLabel}
          {brightnessLabel}
          {areaValueText}
          {hueLabel}
          {hexLabel}
          {eyedropperLabel}
          on:input={onPanelInput}
          on:change={onPanelChange}
        />
      </Popover>
    {/if}
  </div>
</div>

<!-- A hidden field carries the value into a native form and SvelteKit form actions,
     which never see the custom control itself. -->
{#if name}<input type="hidden" {name} value={value || ''} {disabled} />{/if}

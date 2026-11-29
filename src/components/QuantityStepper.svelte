<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A compact "− 1 +" for a cart row or a product page. The number is a
   * WAI-ARIA spinbutton: ArrowUp/Down add or take a `step`, PageUp/PageDown
   * ten steps, Home/End go to `min`/`max`, and typed digits are read when the
   * field loses focus or Enter is pressed. The buttons stay out of the tab
   * order, as the pattern asks, and repeat while held unless `repeat` is off.
   * A button at its bound is disabled.
   *
   * `label` names the field ("Quantity"); it is visible with `showLabel`,
   * otherwise only spoken, since a cart row already says what is counted.
   * `name` sends the number with a form. On a touch screen the buttons grow to
   * a finger's size.
   *
   * size: sm | md
   */
  import { createEventDispatcher, onDestroy } from 'svelte';

  export let value = 1;
  export let min = 1;
  export let max = 99;
  export let step = 1;
  export let label = 'Quantity';
  export let showLabel = false;
  export let decrementLabel = 'Decrease quantity';
  export let incrementLabel = 'Increase quantity';
  export let size = 'md';
  export let name = '';
  export let id = '';
  export let disabled = false;
  export let repeat = true;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-quantity-${++counter}`;
  $: fieldId = id || fallbackId;

  let draft = null;
  let repeatTimer = null;
  let repeatDelay = null;
  let pressed = false;

  $: atMin = value <= min;
  $: atMax = value >= max;
  $: if (atMin || atMax) stopRepeat();

  function clamp(number) {
    const stepped = Math.round((number - min) / step) * step + min;
    return Math.min(max, Math.max(min, stepped));
  }

  function commit(next) {
    const clean = Number.isFinite(next) ? clamp(next) : value;
    draft = null;
    if (clean === value) return;
    value = clean;
    dispatch('change', value);
  }

  function nudge(times) {
    const typed = draft === null ? value : Number.parseInt(draft, 10);
    commit((Number.isFinite(typed) ? typed : value) + step * times);
  }

  function startRepeat(event, times) {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    stopRepeat();
    pressed = true;
    nudge(times);
    if (!repeat) return;
    repeatDelay = setTimeout(() => {
      repeatTimer = setInterval(() => nudge(times), 80);
    }, 450);
  }

  // A click with no press before it is the keyboard or a screen reader; it steps once.
  function onButtonClick(times) {
    if (pressed) {
      pressed = false;
      return;
    }
    if (!disabled) nudge(times);
  }

  function endPress() {
    stopRepeat();
    pressed = false;
  }

  function stopRepeat() {
    clearTimeout(repeatDelay);
    clearInterval(repeatTimer);
    repeatDelay = null;
    repeatTimer = null;
  }

  onDestroy(stopRepeat);

  function onKeydown(event) {
    if (event.key === 'ArrowUp') nudge(1);
    else if (event.key === 'ArrowDown') nudge(-1);
    else if (event.key === 'PageUp') nudge(10);
    else if (event.key === 'PageDown') nudge(-10);
    else if (event.key === 'Home') commit(min);
    else if (event.key === 'End' && Number.isFinite(max)) commit(max);
    else if (event.key === 'Enter') {
      if (draft !== null) commit(Number.parseInt(draft, 10));
      return;
    } else return;
    event.preventDefault();
  }

  function onInput(event) {
    // Only digits: a quantity is a whole count.
    const digits = event.currentTarget.value.replace(/\D/g, '');
    event.currentTarget.value = digits;
    draft = digits;
  }

  function onBlur() {
    if (draft !== null) commit(draft === '' ? value : Number.parseInt(draft, 10));
  }

  const heights = { sm: 'h-7 text-xs', md: 'h-9 text-sm' };
  const widths = { sm: 'w-7', md: 'w-9' };
  const fields = { sm: 'w-8', md: 'w-10' };
</script>

<div class="inline-flex flex-col {className}">
  {#if showLabel}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">{label}</label>
  {/if}
  <div
    class="inline-flex items-stretch overflow-hidden rounded-ui border border-line-control bg-surface transition-colors duration-fast focus-within:border-ink focus-within:shadow-[0_0_0_1px_var(--ui-ink)] max-sm:h-11 touch:h-11 {heights[
      size
    ] || heights.md} {disabled ? 'cursor-not-allowed opacity-50' : ''}"
  >
    <button
      type="button"
      tabindex="-1"
      aria-label={decrementLabel}
      aria-controls={fieldId}
      disabled={disabled || atMin}
      class="inline-flex shrink-0 items-center justify-center text-ink-soft transition-colors duration-fast hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-30 max-sm:w-11 touch:w-11 {widths[
        size
      ] || widths.md}"
      on:pointerdown|preventDefault={(event) => startRepeat(event, -1)}
      on:click={() => onButtonClick(-1)}
      on:pointerup={stopRepeat}
      on:pointerleave={endPress}
      on:pointercancel={endPress}
    >
      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>
    <input
      id={fieldId}
      type="text"
      inputmode="numeric"
      role="spinbutton"
      autocomplete="off"
      aria-label={showLabel ? undefined : label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={Number.isFinite(max) ? max : undefined}
      {disabled}
      value={draft ?? String(value)}
      class="min-w-0 bg-transparent text-center font-bold tabular-nums text-ink outline-none disabled:cursor-not-allowed {fields[
        size
      ] || fields.md}"
      on:input={onInput}
      on:blur={onBlur}
      on:keydown={onKeydown}
    />
    <button
      type="button"
      tabindex="-1"
      aria-label={incrementLabel}
      aria-controls={fieldId}
      disabled={disabled || atMax}
      class="inline-flex shrink-0 items-center justify-center text-ink-soft transition-colors duration-fast hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-30 max-sm:w-11 touch:w-11 {widths[
        size
      ] || widths.md}"
      on:pointerdown|preventDefault={(event) => startRepeat(event, 1)}
      on:click={() => onButtonClick(1)}
      on:pointerup={stopRepeat}
      on:pointerleave={endPress}
      on:pointercancel={endPress}
    >
      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
    </button>
  </div>
  {#if name}<input type="hidden" {name} {value} {disabled} />{/if}
</div>

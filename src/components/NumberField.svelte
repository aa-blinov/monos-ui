<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A number with a step. The field is a WAI-ARIA spinbutton: ArrowUp/Down add
   * or take a `step`, Shift or PageUp/PageDown ten, Home/End go to `min`/`max`.
   * The minus and plus buttons repeat while held. Typing is free; the value is
   * read, clamped and rounded to the step when the field loses focus or Enter
   * is pressed, so a half-typed number is never thrown away mid-word.
   *
   * `value` is a number or `null` for an empty field. `format` draws the value
   * when the field is not being edited, through `Intl.NumberFormat` options.
   * `unit` is a short suffix such as `px` or `%`.
   */
  import { createEventDispatcher, onDestroy } from 'svelte';

  export let value = null;
  export let min = -Infinity;
  export let max = Infinity;
  export let step = 1;
  export let label = '';
  export let hint = '';
  export let error = '';
  export let unit = '';
  export let placeholder = '';
  export let locale = undefined;
  export let format = null;
  export let size = 'md';
  export let variant = 'underline';
  export let id = '';
  export let name = '';
  export let disabled = false;
  export let required = false;
  export let decrementLabel = 'Decrease';
  export let incrementLabel = 'Increase';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-number-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let editing = false;
  let draft = '';
  let repeatTimer = null;
  let repeatDelay = null;
  let pressed = false;

  // Decimals are counted from the step and from `min`, in plain notation, so
  // `step={1e-7}` or `min={0.25}` with `step={0.5}` keep their precision.
  const places = (number) => {
    if (!Number.isFinite(number)) return 0;
    const [mantissa, exponent] = String(number).toLowerCase().split('e');
    const fraction = (mantissa.split('.')[1] || '').length;
    return Math.max(0, fraction - Number(exponent || 0));
  };
  $: decimals = Math.min(20, Math.max(places(step), places(min)));
  $: formatter = new Intl.NumberFormat(locale, format || { maximumFractionDigits: Math.max(decimals, 6) });
  $: shown = editing
    ? draft
    : value === null || value === undefined || Number.isNaN(value)
      ? ''
      : formatter.format(value);
  $: atMin = value !== null && value <= min;
  $: atMax = value !== null && value >= max;
  // A button that reaches its bound is disabled and no longer hears pointerup.
  $: if (atMin || atMax) stopRepeat();

  const heights = { sm: 'h-7 text-xs', md: 'h-9 text-sm', lg: 'h-11 text-sm' };
  const buttonWidths = { sm: 'w-7', md: 'w-9', lg: 'w-11' };

  function round(number) {
    const base = Number.isFinite(min) ? min : 0;
    const stepped = Math.round((number - base) / step) * step + base;
    return Number(stepped.toFixed(decimals));
  }

  function commit(next, event = 'change') {
    const clean = next === null ? null : Math.min(max, Math.max(min, round(next)));
    if (clean === value) return;
    value = clean;
    dispatch(event, value);
  }

  $: decimalMark =
    new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value || '.';
  // The locale's own digits (Arabic-Indic, Devanagari…) read back as 0-9.
  $: digitMap = (() => {
    const map = new Map();
    const plain = new Intl.NumberFormat(locale, { useGrouping: false });
    for (let digit = 0; digit <= 9; digit += 1) map.set(plain.format(digit), String(digit));
    return map;
  })();
  // What the field writes for editing: plain digits and the locale's decimal
  // mark, never grouping, so reading it back is exact (1.234 stays 1.234 in German).
  const editable = (number) =>
    number === null || number === undefined ? '' : String(number).replace('.', decimalMark);

  // Both the comma and the point are accepted, and grouping is understood, so a
  // value pasted from the field's own display reads back the same:
  // - with both marks, the last one is the decimal mark (`1.234,5`, `1,234.5`);
  // - one mark repeated groups thousands (`1,234,567`);
  // - one mark once is the locale's decimal mark, or groups when exactly three
  //   digits follow it (`1,234` in English), and is a decimal mark otherwise (`0,5`).
  function parse(text) {
    let cleaned = Array.from(String(text))
      .map((char) => digitMap.get(char) ?? char)
      .join('')
      .replace(/[\s\u00a0\u202f']/g, '')
      .replace(/[^\d.,eE+-]/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '+') return null;
    const marks = cleaned.match(/[.,]/g) || [];
    if (marks.length) {
      const last = Math.max(cleaned.lastIndexOf(','), cleaned.lastIndexOf('.'));
      const mark = cleaned[last];
      const digitsAfter = cleaned.slice(last + 1).replace(/[eE].*$/, '').length;
      let decimal;
      if (new Set(marks).size > 1) decimal = true;
      else if (marks.length > 1) decimal = false;
      else decimal = mark === decimalMark || digitsAfter !== 3;
      const head = cleaned.slice(0, last).replace(/[.,]/g, '');
      cleaned = decimal ? `${head}.${cleaned.slice(last + 1)}` : `${head}${cleaned.slice(last + 1)}`;
    }
    const number = Number(cleaned);
    return Number.isNaN(number) ? value : number;
  }

  // A half-typed number is the starting point, so an arrow never throws it away.
  function nudge(times) {
    const typed = editing ? parse(draft) : value;
    const start = typed ?? value;
    const base = start ?? (Number.isFinite(min) && min > 0 ? min : 0);
    commit(start === null || start === undefined ? base : base + step * times);
    if (editing) draft = editable(value);
  }

  // Only a primary press repeats; a second finger restarts the one repeat
  // instead of leaving an orphan running.
  function startRepeat(event, times) {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    stopRepeat();
    pressed = true;
    nudge(times);
    repeatDelay = setTimeout(() => {
      repeatTimer = setInterval(() => nudge(times), 60);
    }, 400);
  }

  // A click with no pointer press before it comes from the keyboard or a screen
  // reader (NVDA's Enter, VoiceOver's VO+Space); it steps once.
  function onButtonClick(times) {
    if (pressed) {
      pressed = false;
      return;
    }
    if (!disabled) nudge(times);
  }

  // A press that ends off the button never clicks; it must not swallow the
  // next click from the keyboard or a screen reader.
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

  function onFocus() {
    editing = true;
    draft = editable(value);
  }

  function onBlur() {
    commit(parse(draft));
    editing = false;
  }

  function onKeydown(event) {
    const big = event.shiftKey ? 10 : 1;
    if (event.key === 'ArrowUp') nudge(big);
    else if (event.key === 'ArrowDown') nudge(-big);
    else if (event.key === 'PageUp') nudge(10);
    else if (event.key === 'PageDown') nudge(-10);
    else if (event.key === 'Home' && Number.isFinite(min)) commit(min);
    else if (event.key === 'End' && Number.isFinite(max)) commit(max);
    else if (event.key === 'Enter') {
      commit(parse(draft));
      draft = editable(value);
      return;
    } else return;
    event.preventDefault();
    draft = editable(value);
  }

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface ${error ? 'border-danger focus-within:border-danger focus-within:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus-within:border-ink focus-within:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent ${error ? 'border-danger' : 'border-line-control focus-within:border-ink focus-within:shadow-[0_1px_0_0_var(--ui-ink)]'}`;
</script>

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">
      {label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}
    </label>
  {/if}
  <div
    class="flex items-stretch overflow-hidden transition-colors duration-fast max-sm:h-11 touch:h-11 {heights[size] ||
      heights.md} {shape} {disabled ? 'cursor-not-allowed opacity-50' : ''}"
  >
    <button
      type="button"
      tabindex="-1"
      aria-label={decrementLabel}
      aria-controls={fieldId}
      disabled={disabled || atMin}
      class="inline-flex shrink-0 items-center justify-center text-ink-soft transition-colors duration-fast hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-30 max-sm:w-11 touch:w-11 {buttonWidths[
        size
      ] || buttonWidths.md}"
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
    <div class="relative flex min-w-0 flex-1 items-center">
      <input
        id={fieldId}
        type="text"
        inputmode={decimals || min < 0 ? 'decimal' : 'numeric'}
        role="spinbutton"
        autocomplete="off"
        aria-valuenow={value ?? undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={value === null ? undefined : `${formatter.format(value)}${unit ? ` ${unit}` : ''}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {placeholder}
        {disabled}
        {required}
        value={shown}
        class="h-full w-full min-w-0 bg-transparent text-center tabular-nums text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed {unit
          ? 'pe-7'
          : ''}"
        on:input={(event) => (draft = event.currentTarget.value)}
        on:focus={onFocus}
        on:blur={onBlur}
        on:keydown={onKeydown}
      />
      {#if unit}
        <span class="pointer-events-none absolute end-2 text-xs text-ink-faint" aria-hidden="true">{unit}</span>
      {/if}
    </div>
    <button
      type="button"
      tabindex="-1"
      aria-label={incrementLabel}
      aria-controls={fieldId}
      disabled={disabled || atMax}
      class="inline-flex shrink-0 items-center justify-center text-ink-soft transition-colors duration-fast hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-30 max-sm:w-11 touch:w-11 {buttonWidths[
        size
      ] || buttonWidths.md}"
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
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
  <!-- The form gets the plain value, not the localised text the field shows. -->
  {#if name}<input type="hidden" {name} value={value ?? ''} {disabled} />{/if}
</div>

<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A money input with a currency code or symbol and locale-aware formatting
   * on blur. Keeps `value` as a number (or `null` when empty) and formats the
   * display string when the user leaves the field.
   *
   * variant: underline | boxed
   */
  import { createEventDispatcher } from 'svelte';

  export let value = null;
  export let currency = 'USD';
  export let symbol = '$';
  export let locale = undefined;
  export let decimals = 2;
  export let min = undefined;
  export let max = undefined;
  export let label = '';
  export let hint = '';
  export let error = '';
  export let placeholder = '0.00';
  export let id = '';
  export let name = '';
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-currency-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  let focused = false;
  let draft = '';

  function formatNumber(num) {
    if (num === null || num === undefined || Number.isNaN(num)) return '';
    try {
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(num);
    } catch {
      return Number(num).toFixed(decimals);
    }
  }

  function parseNumber(text) {
    const cleaned = String(text)
      .replace(/\s+/g, '')
      .replace(/,/g, '.')
      .replace(/[^0-9.-]/g, '');
    if (!cleaned || cleaned === '-' || cleaned === '.') return null;
    const parsed = Number(cleaned);
    if (Number.isNaN(parsed)) return null;
    let clamped = parsed;
    if (min !== undefined && clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    return Number(clamped.toFixed(decimals));
  }

  $: if (!focused) draft = formatNumber(value);

  function onFocus() {
    focused = true;
    draft = value === null || value === undefined || Number.isNaN(value) ? '' : String(value);
  }

  function onInput(event) {
    draft = event.currentTarget.value;
    const parsed = parseNumber(draft);
    value = parsed;
    dispatch('input', parsed);
  }

  function onBlur() {
    focused = false;
    const parsed = parseNumber(draft);
    value = parsed;
    draft = formatNumber(parsed);
    dispatch('change', parsed);
  }

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface px-3 ${error ? 'border-danger focus-within:border-danger focus-within:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus-within:border-ink focus-within:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent px-1 ${error ? 'border-danger focus-within:border-danger focus-within:shadow-[0_1px_0_0_var(--ui-danger)]' : 'border-line-control focus-within:border-ink focus-within:shadow-[0_1px_0_0_var(--ui-ink)]'}`;
</script>

<div class="min-w-0 {className}">
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">
      {label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}
    </label>
  {/if}
  <div
    class="flex h-9 items-center gap-2 transition-colors duration-fast max-sm:h-11 touch:h-11 {disabled
      ? 'opacity-50'
      : ''} {shape}"
  >
    {#if symbol}
      <span class="shrink-0 select-none text-sm font-medium text-ink-faint" aria-hidden="true">{symbol}</span>
    {/if}
    <input
      id={fieldId}
      {name}
      type="text"
      inputmode="decimal"
      dir="ltr"
      {placeholder}
      {disabled}
      {required}
      value={draft}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      class="h-full min-w-0 flex-1 bg-transparent text-sm tabular-nums text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
      on:focus={onFocus}
      on:input={onInput}
      on:blur={onBlur}
      {...$$restProps}
    />
    {#if currency}
      <span class="shrink-0 select-none text-whisper uppercase tracking-widest text-ink-faint">{currency}</span>
    {/if}
  </div>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

<script context="module">
  let counter = 0;

  const DEFAULT_COUNTRIES = [
    { code: 'US', dial: '+1', label: 'US (+1)' },
    { code: 'GB', dial: '+44', label: 'UK (+44)' },
    { code: 'DE', dial: '+49', label: 'DE (+49)' },
    { code: 'RU', dial: '+7', label: 'RU (+7)' },
    { code: 'KZ', dial: '+7', label: 'KZ (+7)' },
  ];
</script>

<script>
  /**
   * A phone number input with a country dial-code selector and lightweight
   * digit grouping. Keeps `country` (ISO code) and `value` (local digits)
   * bindable, and dispatches `{ value, country, dial, e164 }` on change.
   *
   * variant: underline | boxed
   */
  import { createEventDispatcher } from 'svelte';

  export let value = '';
  export let country = 'US';
  export let countries = DEFAULT_COUNTRIES;
  export let label = '';
  export let hint = '';
  export let error = '';
  export let placeholder = '555 123 4567';
  export let countryLabel = 'Country code';
  export let id = '';
  export let name = '';
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-phone-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;
  $: currentCountry = countries.find((c) => c.code === country) || countries[0] || DEFAULT_COUNTRIES[0];

  function digitsOnly(text) {
    return String(text || '')
      .replace(/\D/g, '')
      .slice(0, 15);
  }

  function formatDigits(raw) {
    const d = digitsOnly(raw);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
    if (d.length <= 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
    return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 10)} ${d.slice(10)}`;
  }

  $: display = formatDigits(value);

  function emit(eventName) {
    const digits = digitsOnly(value);
    const dial = currentCountry?.dial || '';
    dispatch(eventName, {
      value: digits,
      country: currentCountry?.code || country,
      dial,
      e164: digits ? `${dial}${digits}` : '',
    });
  }

  function onInput(event) {
    value = digitsOnly(event.currentTarget.value);
    emit('input');
  }

  function onCountryChange(event) {
    country = event.currentTarget.value;
    emit('change');
  }

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface px-2.5 ${error ? 'border-danger focus-within:border-danger focus-within:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus-within:border-ink focus-within:shadow-[0_0_0_1px_var(--ui-ink)]'}`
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
    <select
      aria-label={countryLabel}
      value={country}
      {disabled}
      on:change={onCountryChange}
      class="h-full shrink-0 cursor-pointer border-e border-line bg-transparent pe-2 text-xs font-medium text-ink-soft outline-none hover:text-ink disabled:cursor-not-allowed"
    >
      {#each countries as item (item.code)}
        <option value={item.code} class="bg-canvas text-ink">{item.label ?? `${item.code} (${item.dial})`}</option>
      {/each}
    </select>
    <input
      id={fieldId}
      {name}
      type="tel"
      inputmode="tel"
      autocomplete="tel-national"
      dir="ltr"
      {placeholder}
      {disabled}
      {required}
      value={display}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      class="h-full min-w-0 flex-1 bg-transparent text-sm tabular-nums text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
      on:input={onInput}
      on:blur={() => emit('change')}
      {...$$restProps}
    />
  </div>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

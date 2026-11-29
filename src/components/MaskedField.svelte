<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A labelled field that writes its own separators: a phone number, a card
   * number, an expiry date. `mask` is a pattern where `9` takes a digit, `a` a
   * letter and `*` either; every other character is written by the field, and
   * a backslash makes the next one literal (`\9`). `value` is only what was
   * typed into the slots (`9161234567` for `+7 (999) 999-99-99`), null before
   * anything is set, and is bindable; `name` sends that raw value with a form.
   *
   * Typing, deleting in the middle and pasting keep the caret where the person
   * expects it. Backspace over a separator removes the character before it. A
   * paste or an autofill reads against the mask, so `+7 916 123-45-67`,
   * `79161234567` and `9161234567` all land the same. `complete` turns true
   * once every slot is filled, and `complete` is dispatched then.
   *
   * With `currency` set to an ISO code the field takes an amount instead: it
   * edits plain digits with either decimal mark and shows the amount in the
   * `locale`'s currency format once it loses focus. `value` is then a number
   * or null.
   *
   * `placeholder` defaults to the mask with `placeholderChar` in each slot.
   * `inputmode` defaults to a number pad for a mask of digits; set `tel` for a
   * phone. `autocomplete` passes through (`tel`, `cc-number`, `cc-exp`).
   *
   * variant: underline | boxed
   * size:    sm | md | lg
   */
  import { createEventDispatcher, tick } from 'svelte';
  import {
    applyEdit,
    capacity,
    caretAfter,
    maskInputMode,
    maskPlaceholder,
    parseAmount,
    parseMask,
    renderMasked,
  } from '../mask.js';

  export let value = null;
  export let mask = '';
  export let currency = '';
  export let locale = undefined;
  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let name = '';
  export let placeholder = undefined;
  export let placeholderChar = '_';
  export let inputmode = undefined;
  export let autocomplete = undefined;
  export let size = 'md';
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;
  export let complete = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-masked-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let input;
  let editing = false;
  let draft = '';

  $: money = Boolean(currency);
  $: tokens = parseMask(mask);
  $: slots = capacity(tokens);
  $: amountFormat = (() => {
    if (!money) return null;
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency });
    } catch {
      return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
  })();
  $: decimalMark =
    new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value || '.';

  // A value from the host is cut to what the mask can hold, so the field and
  // the form always agree on what was entered.
  $: rendered = money ? null : renderMasked(value ?? '', tokens);
  $: trim(value, tokens, money);
  function trim(current, maskTokens, isMoney) {
    if (isMoney || current === null || current === undefined) return;
    const fitted = renderMasked(current, maskTokens).raw;
    if (fitted !== current) value = fitted;
  }

  $: shown = money
    ? editing
      ? draft
      : value === null || value === undefined || value === ''
        ? ''
        : amountFormat.format(Number(value))
    : (rendered?.shown ?? '');

  $: isComplete = money
    ? value !== null && value !== undefined && value !== ''
    : slots > 0 && (value ?? '').length === slots;
  $: if (isComplete !== complete) {
    complete = isComplete;
    if (complete) dispatch('complete', value);
  }

  $: mode = inputmode ?? (money ? 'decimal' : maskInputMode(tokens));
  $: hintText = placeholder ?? (money ? '' : maskPlaceholder(tokens, placeholderChar));

  function placeCaret(position) {
    if (!input || typeof input.setSelectionRange !== 'function') return;
    input.setSelectionRange(position, position);
  }

  async function onInput(event) {
    if (money) {
      draft = event.currentTarget.value;
      value = parseAmount(draft, decimalMark);
      dispatch('input', value);
      return;
    }
    const before = shown;
    const result = applyEdit({
      before,
      after: event.currentTarget.value,
      raw: value ?? '',
      tokens,
      inputType: event.inputType || '',
    });
    const next = renderMasked(result.raw, tokens).shown;
    const position = caretAfter(result.caret, tokens, next);
    value = result.raw;
    // Written at once, so the browser never paints the unmasked text; again
    // after the update, since a re-render may move the caret to the end.
    event.currentTarget.value = next;
    placeCaret(position);
    dispatch('input', value);
    await tick();
    if (document.activeElement === input) placeCaret(position);
  }

  function onFocus() {
    if (!money) return;
    editing = true;
    draft = value === null || value === undefined || value === '' ? '' : String(value).replace('.', decimalMark);
  }

  function onBlur() {
    if (money) editing = false;
    dispatch('change', value);
  }

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface px-3 ${error ? 'border-danger focus:border-danger focus:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent px-1 ${error ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}`;
  const sizes = { sm: 'h-7 text-xs', md: 'h-9 text-sm', lg: 'h-11 text-sm' };
</script>

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
      >{label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}</label
    >
  {/if}
  <!-- A pattern of digits and separators reads left to right in every language,
       like a phone number on a page of Arabic text. -->
  <input
    bind:this={input}
    id={fieldId}
    type="text"
    dir={money ? undefined : 'ltr'}
    inputmode={mode}
    {autocomplete}
    placeholder={hintText || undefined}
    {disabled}
    {required}
    value={shown}
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={describedBy}
    class="w-full tabular-nums text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-50 {money
      ? ''
      : 'text-start'} {sizes[size] || sizes.md} max-sm:h-11 touch:h-11 {shape}"
    on:input={onInput}
    on:focus={onFocus}
    on:blur={onBlur}
    on:keydown
  />
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
  <!-- The form gets the raw characters, not the separators the field draws. -->
  {#if name}<input type="hidden" {name} value={value ?? ''} {disabled} />{/if}
</div>

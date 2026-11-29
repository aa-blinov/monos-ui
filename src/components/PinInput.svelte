<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A one-time code or PIN, drawn as one box per character. `value` is a plain
   * string, bindable, never longer than `length`. Each box is its own input so
   * a screen reader announces "digit 3 of 6"; the first box carries
   * `autocomplete="one-time-code"` so the phone can offer the code from a text
   * message, and a paste anywhere fills every box from that point on.
   *
   * Typing moves forward, Backspace clears and steps back, Left/Right and
   * Home/End move between boxes. `type` is `numeric` (digits only, numeric
   * keyboard) or `alphanumeric` (letters upper-cased). `mask` hides what was
   * typed. When the last box is filled the component dispatches `complete`
   * with the value; every change dispatches `change`.
   *
   * `label` names the group; `boxLabel(index, length)` names each box and
   * defaults to English.
   */
  import { createEventDispatcher, onMount, tick } from 'svelte';

  export let value = '';
  export let length = 6;
  export let mask = false;
  export let type = 'numeric';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let disabled = false;
  export let autofocus = false;
  export let id = '';
  export let name = '';
  export let boxLabel = (index, total) => `Character ${index + 1} of ${total}`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-pin-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let inputs = [];

  $: pattern = type === 'numeric' ? /[0-9]/ : /[0-9a-z]/i;
  $: chars = Array.from({ length }, (_, index) => String(value ?? '')[index] ?? '');

  function clean(text) {
    return Array.from(String(text))
      .filter((char) => pattern.test(char))
      .map((char) => (type === 'numeric' ? char : char.toUpperCase()))
      .join('');
  }

  async function focusBox(index) {
    await tick();
    const target = inputs[Math.max(0, Math.min(length - 1, index))];
    target?.focus();
    target?.select?.();
  }

  function write(next) {
    const trimmed = next.slice(0, length);
    if (trimmed === value) return;
    value = trimmed;
    dispatch('change', value);
    if (value.length === length) dispatch('complete', value);
  }

  // Characters live in a dense string, so a box can only be filled up to the first gap.
  function put(index, text) {
    const current = chars.slice();
    const from = Math.min(index, String(value ?? '').length);
    Array.from(text).forEach((char, offset) => {
      if (from + offset < length) current[from + offset] = char;
    });
    write(current.join(''));
    return from + text.length;
  }

  // What the keystroke added to a box that already held a character. Two
  // characters are the old one and a new one, on either side of the caret;
  // more than two are a whole code from autofill or a keyboard suggestion.
  function fresh(typed, old) {
    if (!old || typed.length === 1) return typed;
    if (typed.length === 2) {
      if (typed[0] === old) return typed[1];
      if (typed[1] === old) return typed[0];
    }
    return typed;
  }

  function onInput(event, index) {
    const typed = clean(event.currentTarget.value);
    // The browser has already written the raw keystroke; put the box back to the model.
    event.currentTarget.value = chars[index];
    if (!typed) return;
    void focusBox(put(index, fresh(typed, chars[index])));
  }

  function onPaste(event, index) {
    const text = clean(event.clipboardData?.getData('text') ?? '');
    event.preventDefault();
    if (!text) return;
    const next = put(index, text);
    void focusBox(next);
  }

  function onKeydown(event, index) {
    const key = event.key;
    if (key === 'Backspace') {
      event.preventDefault();
      const target = chars[index] ? index : index - 1;
      if (target < 0) return;
      const current = String(value ?? '');
      write(current.slice(0, target) + current.slice(target + 1));
      void focusBox(target);
    } else if (key === 'Delete') {
      event.preventDefault();
      const current = String(value ?? '');
      write(current.slice(0, index) + current.slice(index + 1));
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      void focusBox(index - 1);
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      void focusBox(Math.min(index + 1, String(value ?? '').length));
    } else if (key === 'Home') {
      event.preventDefault();
      void focusBox(0);
    } else if (key === 'End') {
      event.preventDefault();
      void focusBox(Math.min(String(value ?? '').length, length - 1));
    }
  }

  // Focus is never pulled back: that would trap Tab and a screen reader's
  // cursor (WCAG 2.1.2). Typing in a box past the first gap fills the gap anyway.
  function onFocus(event) {
    event.currentTarget.select();
  }

  onMount(() => {
    if (autofocus && !disabled) void focusBox(Math.min(String(value ?? '').length, length - 1));
  });
</script>

<div class={className}>
  {#if label}
    <p id="{fieldId}-label" class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">{label}</p>
  {/if}
  <div
    role="group"
    dir="ltr"
    aria-labelledby={label ? `${fieldId}-label` : undefined}
    aria-describedby={describedBy}
    class="flex flex-wrap gap-2"
  >
    {#each chars as char, index}
      <input
        bind:this={inputs[index]}
        id={index === 0 ? fieldId : `${fieldId}-${index}`}
        type={mask ? 'password' : 'text'}
        inputmode={type === 'numeric' ? 'numeric' : 'text'}
        autocomplete={index === 0 ? 'one-time-code' : 'off'}
        autocapitalize={type === 'numeric' ? 'off' : 'characters'}
        spellcheck="false"
        maxlength={length}
        aria-label={boxLabel(index, length)}
        aria-invalid={error ? 'true' : undefined}
        {disabled}
        value={char}
        class="h-11 w-10 rounded-ui border bg-surface text-center text-base tabular-nums text-ink outline-none transition-colors duration-fast focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)] disabled:cursor-not-allowed disabled:opacity-50 max-sm:h-12 touch:h-12 max-sm:w-11 touch:w-11 {error
          ? 'border-danger'
          : char
            ? 'border-ink-soft'
            : 'border-line-control'}"
        on:input={(event) => onInput(event, index)}
        on:paste={(event) => onPaste(event, index)}
        on:keydown={(event) => onKeydown(event, index)}
        on:focus={(event) => onFocus(event, index)}
      />
    {/each}
  </div>
  {#if name}
    <input type="hidden" {name} {value} {disabled} />
  {/if}
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

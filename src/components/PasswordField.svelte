<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A password field with a show and hide button. The button is a toggle
   * (`aria-pressed`) whose name stays `showLabel`, as the WAI-ARIA toggle
   * pattern asks; pressing it with a pointer keeps focus and the caret in the
   * field.
   *
   * `strength` shows a meter under a new password: four segments and a word from
   * `strengthLabels` (0 to 4), so the level is never colour alone. The word is
   * announced politely when the level changes and is part of the field's
   * description. The score comes from the host's `score(password)` (0 to 4), or
   * from a small built-in estimate that rewards length and marks down common
   * words, runs and repeats; it is a hint, not a policy.
   *
   * `requirements` (`{ label, test(password) }[]`) is a checklist under the
   * field; each line says `metLabel` or `unmetLabel` to a screen reader.
   *
   * Use `autocomplete="new-password"` on a sign-up or change form, so a password
   * manager offers a new one; the default suits a sign-in form.
   *
   * variant: underline | boxed
   * size:    sm | md | lg
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { passwordStrength } from '../password.js';

  export let value = '';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let name = '';
  export let placeholder = '';
  export let autocomplete = 'current-password';
  export let size = 'md';
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;
  export let visible = false;
  export let showLabel = 'Show password';
  export let strength = false;
  export let score = null;
  export let strengthLabel = 'Strength';
  export let strengthLabels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  export let requirements = [];
  export let metLabel = 'met';
  export let unmetLabel = 'not met';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-password-${++counter}`;
  let input;

  $: fieldId = id || fallbackId;
  $: strengthId = `${fieldId}-strength`;
  $: requirementsId = `${fieldId}-requirements`;
  $: describedBy =
    [
      hint && !error ? `${fieldId}-hint` : '',
      error ? `${fieldId}-error` : '',
      strength && value ? strengthId : '',
      requirements.length ? requirementsId : '',
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  $: level = Math.max(
    0,
    Math.min(4, Math.round(Number(typeof score === 'function' ? score(value) : passwordStrength(value)) || 0)),
  );
  $: levelWord = strengthLabels[level] ?? '';
  // One more lit segment per level; an empty field lights none.
  $: lit = value ? Math.max(1, level) : 0;
  $: tone = level <= 1 ? 'bg-danger' : level === 2 ? 'bg-warning' : 'bg-success';
  $: checks = requirements.map((rule) => ({ label: rule.label, met: Boolean(rule.test?.(value ?? '')) }));

  const sizes = {
    sm: 'h-7 text-xs',
    md: 'h-9 text-sm',
    lg: 'h-11 text-sm',
  };
  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface ps-3 ${error ? 'border-danger focus:border-danger focus:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent ps-1 ${error ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}`;

  function onInput(event) {
    value = event.currentTarget.value;
    dispatch('input', event);
  }

  // A pointer press would move focus to the button and drop the caret; the
  // field keeps both. A keyboard press leaves focus on the button, where it is.
  function keepFocus(event) {
    if (document.activeElement === input) event.preventDefault();
  }

  async function toggle() {
    const hadFocus = document.activeElement === input;
    const start = input?.selectionStart ?? null;
    const end = input?.selectionEnd ?? null;
    visible = !visible;
    dispatch('toggle', visible);
    await tick();
    if (hadFocus && input && start !== null) {
      input.focus();
      input.setSelectionRange(start, end);
    }
  }
</script>

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
      >{label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}</label
    >
  {/if}
  <div class="relative">
    <input
      bind:this={input}
      id={fieldId}
      type={visible ? 'text' : 'password'}
      {name}
      {placeholder}
      {disabled}
      {required}
      {autocomplete}
      {value}
      autocapitalize="off"
      spellcheck="false"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      class="w-full pe-11 text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-50 {sizes[
        size
      ] || sizes.md} max-sm:h-11 touch:h-11 {shape}"
      on:input={onInput}
      on:change={(event) => dispatch('change', event)}
      on:keydown={(event) => dispatch('keydown', event)}
      on:focus={(event) => dispatch('focus', event)}
      on:blur={(event) => dispatch('blur', event)}
      {...$$restProps}
    />
    <button
      type="button"
      aria-label={showLabel}
      aria-pressed={visible ? 'true' : 'false'}
      aria-controls={fieldId}
      {disabled}
      class="absolute end-0.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-ui text-ink-soft outline-none transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] disabled:cursor-not-allowed disabled:opacity-40 max-sm:h-10 max-sm:w-10 touch:h-10 touch:w-10"
      on:pointerdown={keepFocus}
      on:mousedown={keepFocus}
      on:click={toggle}
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
        <circle cx="12" cy="12" r="2.75" stroke="currentColor" stroke-width="1.7" />
        {#if visible}
          <path d="m4 4 16 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        {/if}
      </svg>
    </button>
  </div>

  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}

  {#if strength}
    <div class="mt-2 flex min-h-4 items-center gap-3">
      <!-- The live region stays in the page while the field is empty, so its first word is heard. -->
      <div class="flex flex-1 gap-1" class:invisible={!value} aria-hidden="true">
        {#each [1, 2, 3, 4] as segment (segment)}
          <span class="h-1 flex-1 rounded-full transition-colors duration-fast {segment <= lit ? tone : 'bg-surface-2'}"
          ></span>
        {/each}
      </div>
      <!-- Polite: the word changes with the level, not with every key. -->
      <p id={strengthId} class="shrink-0 text-xs text-ink-soft" aria-live="polite">
        <!-- An expression, so the compiler keeps the space before the word. -->
        {#if value}<span class="sr-only">{`${strengthLabel}: `}</span>{levelWord}{/if}
      </p>
    </div>
  {/if}

  {#if checks.length}
    <ul id={requirementsId} class="mt-2 space-y-1 text-xs">
      {#each checks as check, index (index)}
        <li class="flex items-start gap-2 {check.met ? 'text-ink' : 'text-ink-soft'}">
          <svg class="mt-0.5 h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {#if check.met}
              <path
                d="m5 12.5 4.5 4.5L19 7.5"
                class="text-success-text"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            {:else}
              <circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.7" />
            {/if}
          </svg>
          <span>{check.label}<span class="sr-only">, {check.met ? metLabel : unmetLabel}</span></span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

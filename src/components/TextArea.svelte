<script context="module">
  let counter = 0;
</script>

<script>
  /** A multi-line field with the same label, hint and error rhythm as TextField. */
  export let value = '';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let name = '';
  export let placeholder = '';
  export let rows = 4;
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;

  let className = '';
  export { className as class };

  const fallbackId = `ui-textarea-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface px-3 py-2 ${error ? 'border-danger focus:border-danger focus:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent px-1 py-2 ${error ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}`;
</script>

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
      >{label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}</label
    >
  {/if}
  <textarea
    id={fieldId}
    {name}
    {placeholder}
    {rows}
    {disabled}
    {required}
    bind:value
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={describedBy}
    class="block w-full leading-normal text-sm text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-50 {rows <=
    2
      ? 'resize-none overflow-y-auto'
      : 'resize-y'} {shape}"
    on:input
    on:change
    on:keydown
    on:focus
    on:blur
    {...$$restProps}
  ></textarea>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

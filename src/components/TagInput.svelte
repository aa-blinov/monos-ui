<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A controlled tag field: tags are strings, Enter or a comma adds one,
   * Backspace in an empty field removes the last, and suggestions narrow as
   * the person types. `tags` is bindable; `change` carries the next array.
   */
  import { listFlip, pop } from '../motion.js';
  import { createEventDispatcher, tick } from 'svelte';
  import Chip from './Chip.svelte';

  export let tags = [];
  export let suggestions = [];
  export let label = 'Tags';
  export let placeholder = 'Add a tag';
  export let hint = '';
  export let removeLabel = 'Remove';
  export let ariaLabel = '';
  export let testid = '';
  export let suggestionsTestid = '';
  export let prefix = '';
  export let commitOnBlur = false;
  export let disabled = false;
  export let name = '';
  export let max = 0;
  export let id = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  $: fieldId = id || `ui-tag-input-${uid}`;
  $: hintId = `${fieldId}-hint`;
  $: listId = `${fieldId}-suggestions`;

  let value = '';
  let focused = false;
  export let inputEl = null;
  let root;

  $: query = value.trim().replace(/^#/, '');
  $: filtered = suggestions
    .filter((tag) => !tags.includes(tag))
    .filter((tag) => !query || tag.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 6);
  $: showSuggestions = focused && !disabled && filtered.length > 0;

  function commit(next) {
    tags = next;
    dispatch('change', tags);
    dispatch('input', tags);
  }

  // `refocus` is off when the tag is committed because focus is leaving: pulling
  // it back would trap Tab in the field (WCAG 2.1.2).
  function addTag(raw, { refocus = true } = {}) {
    const tag = String(raw || '')
      .trim()
      .replace(/^#/, '');
    if (!tag || tags.includes(tag) || (max > 0 && tags.length >= max)) return;
    value = '';
    commit([...tags, tag]);
    if (refocus) void tick().then(() => inputEl?.focus());
  }

  // The chip and its button leave with the tag; focus goes back to the field
  // instead of falling to the page.
  function removeTag(index) {
    if (disabled) return;
    commit(tags.filter((_, at) => at !== index));
    void tick().then(() => inputEl?.focus());
  }

  function onKeydown(event) {
    // Enter that confirms an IME composition belongs to the composition.
    if (event.isComposing) return;
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(value);
      return;
    }
    if (event.key === 'Backspace' && !value && tags.length) {
      event.preventDefault();
      removeTag(tags.length - 1);
      return;
    }
    if (event.key === 'Escape') {
      focused = false;
      return;
    }
    dispatch('keydown', event);
  }

  function onFocus() {
    focused = true;
  }

  function removeLabelFor(tag) {
    return typeof removeLabel === 'function' ? removeLabel(tag) : removeLabel;
  }

  // Focus that moves to a suggestion or a chip stays inside the field; only
  // leaving the whole component closes the list and commits what was typed.
  function onFocusOut(event) {
    if (root?.contains(event.relatedTarget)) return;
    if (commitOnBlur && value.trim()) addTag(value, { refocus: false });
    focused = false;
  }

  function choose(tag) {
    addTag(tag);
  }
</script>

<div class={className} bind:this={root} on:focusin={onFocus} on:focusout={onFocusOut}>
  <label id={`${fieldId}-label`} for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
    >{label}</label
  >
  <div
    class="flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-ui border border-line-control bg-canvas px-2 py-1 max-sm:min-h-11 touch:min-h-11 {disabled
      ? 'cursor-not-allowed opacity-50'
      : 'focus-within:border-ink focus-within:shadow-[0_0_0_1px_var(--ui-ink)]'}"
    role="group"
    aria-labelledby={label ? `${fieldId}-label` : undefined}
    aria-label={!label ? ariaLabel || undefined : undefined}
  >
    {#each tags as tag, index (tag)}
      <span
        class="inline-flex max-w-full"
        animate:listFlip
        in:pop={{ side: 'point', distance: 0, scale: 0.9 }}
        out:pop={{ side: 'point', distance: 0, scale: 0.9 }}
      >
        <Chip removable={!disabled} removeLabel={removeLabelFor(tag)} on:remove={() => removeTag(index)}
          >{prefix}{tag}</Chip
        >
      </span>
    {/each}
    <input
      bind:this={inputEl}
      id={fieldId}
      bind:value
      {disabled}
      {placeholder}
      data-testid={testid || undefined}
      aria-label={!label ? ariaLabel || undefined : undefined}
      aria-describedby={hint ? hintId : undefined}
      aria-controls={showSuggestions ? listId : undefined}
      autocomplete="off"
      class="min-w-24 flex-1 border-0 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-ink-faint"
      on:keydown={onKeydown}
    />
  </div>
  {#if hint}
    <p id={hintId} class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
  {#if showSuggestions}
    <div
      id={listId}
      in:pop
      out:pop
      role="group"
      data-testid={suggestionsTestid || undefined}
      class="mt-1 w-full rounded-ui border border-line bg-canvas p-1 shadow-overlay"
    >
      {#each filtered as tag (tag)}
        <button
          type="button"
          class="block w-full rounded-ui px-2 py-1.5 text-start text-sm text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink"
          on:mousedown|preventDefault
          on:click={() => choose(tag)}>{prefix}{tag}</button
        >
      {/each}
    </div>
  {/if}
</div>

<!-- A hidden field carries the value into a native form and SvelteKit form actions,
     which never see the custom control itself. -->
{#if name}{#each tags as tag}<input type="hidden" {name} value={tag} {disabled} />{/each}{/if}

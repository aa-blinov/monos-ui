<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Text that turns into a field where it stands: a note renamed in the tree, a
   * card title edited on the card. At rest it is a button that reads as the text
   * and says it can be edited; F2 or Enter (or a click, by `startOn`) opens the
   * field. Enter saves (Ctrl/Cmd+Enter when `multiline`), Escape restores the
   * old text, and leaving the field saves unless the text is invalid.
   *
   * startOn: click | dblclick | manual
   */
  import { createEventDispatcher, tick } from 'svelte';

  export let value = '';
  export let placeholder = '';
  export let label = '';
  export let multiline = false;
  export let required = false;
  export let maxlength = undefined;
  export let validate = undefined;
  export let editing = false;
  export let startOn = 'click';
  export let selectOnEdit = true;
  export let selectBaseName = false;
  export let disabled = false;
  export let rows = 3;
  export let editLabel = 'Edit';
  export let saveLabel = 'Save';
  export let cancelLabel = 'Cancel';
  export let requiredLabel = 'This cannot be empty';
  export let id = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-inline-edit-${++counter}`;
  $: fieldId = id || fallbackId;
  $: errorId = `${fieldId}-error`;

  let draft = value;
  let error = '';
  let wrapper;
  let fieldEl;
  let readEl;
  let wasEditing = false;
  // Set while a save or cancel is in flight, so the focusout it causes is not read as a second save.
  let closing = false;

  $: display = value === '' || value === null || value === undefined ? '' : String(value);

  // A host that sets `editing` itself gets the same entrance as a key or a click.
  $: if (editing !== wasEditing) {
    wasEditing = editing;
    if (editing) void enter();
    else error = '';
  }

  /** Opens the field, the same way F2 does. */
  export function edit() {
    if (disabled) return;
    editing = true;
  }

  async function enter() {
    draft = display;
    error = '';
    await tick();
    if (!fieldEl) return;
    fieldEl.focus();
    const dot = draft.lastIndexOf('.');
    if (selectBaseName && dot > 0) fieldEl.setSelectionRange(0, dot);
    else if (selectOnEdit) fieldEl.select();
    else fieldEl.setSelectionRange(draft.length, draft.length);
  }

  function check(text) {
    if (required && !String(text).trim()) return requiredLabel;
    return (typeof validate === 'function' && validate(text)) || '';
  }

  async function finish(returnFocus) {
    closing = true;
    editing = false;
    await tick();
    closing = false;
    if (returnFocus) readEl?.focus();
  }

  /** Returns false when the text is invalid and the field has to stay open. */
  function save(returnFocus = true) {
    error = check(draft);
    if (error) {
      fieldEl?.focus();
      return false;
    }
    const previous = display;
    const next = draft;
    value = next;
    if (next !== previous) dispatch('save', { value: next, previous });
    void finish(returnFocus);
    return true;
  }

  function cancel() {
    draft = display;
    dispatch('cancel');
    void finish(true);
  }

  function onReadKeydown(event) {
    if (startOn === 'manual' || disabled) return;
    // Enter is taken here rather than left to the button's own click, so it starts the edit in every mode.
    if (event.key === 'F2' || event.key === 'Enter') {
      event.preventDefault();
      edit();
    }
  }

  function onReadClick() {
    if (startOn === 'click') edit();
  }

  function onReadDblclick() {
    if (startOn === 'dblclick') edit();
  }

  function onFieldKeydown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      // The edit ends alone; a Modal or Popover around it stays open.
      event.stopPropagation();
      cancel();
    } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      save(true);
    }
  }

  function onInput(event) {
    draft = event.currentTarget.value;
    // Once a message is showing it follows the text, so it clears as soon as the text is fixed.
    if (error) error = check(draft);
  }

  function onFocusout(event) {
    if (closing || !editing) return;
    // Chrome blurs the read button as it is swapped for the field; that is the
    // edit starting, not focus leaving it.
    if (event.target === readEl) return;
    if (wrapper?.contains(event.relatedTarget)) return;
    // A save on the way out leaves focus where the person sent it.
    if (!save(false)) {
      void tick().then(() => fieldEl?.focus());
    }
  }
</script>

<div class="min-w-0 {className}" bind:this={wrapper} on:focusout={onFocusout}>
  {#if editing}
    <div class="flex items-start gap-1">
      {#if multiline}
        <textarea
          bind:this={fieldEl}
          id={fieldId}
          value={draft}
          {placeholder}
          {rows}
          {required}
          {maxlength}
          aria-label={label || undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          class="min-w-0 flex-1 resize-y border-b bg-transparent px-1 py-1 text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint {error
            ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]'
            : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}"
          on:input={onInput}
          on:keydown={onFieldKeydown}
        ></textarea>
      {:else}
        <input
          bind:this={fieldEl}
          id={fieldId}
          type="text"
          value={draft}
          {placeholder}
          {required}
          {maxlength}
          autocomplete="off"
          aria-label={label || undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          class="h-8 min-w-0 flex-1 border-b bg-transparent px-1 text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint max-sm:h-11 touch:h-11 {error
            ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]'
            : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}"
          on:input={onInput}
          on:keydown={onFieldKeydown}
        />
      {/if}
      <!-- The buttons keep the field focused on press, so a tap on Cancel is not first read as leaving and saving. -->
      <button
        type="button"
        aria-label={saveLabel}
        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ui text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11"
        on:pointerdown|preventDefault
        on:click={() => save(true)}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m20 6-11 11-5-5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        aria-label={cancelLabel}
        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ui text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11"
        on:pointerdown|preventDefault
        on:click={cancel}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </button>
    </div>
    {#if error}
      <p id={errorId} role="alert" class="mt-1 text-xs text-danger-text"><bdi>{error}</bdi></p>
    {/if}
  {:else}
    <!-- The visible text leads the name, so a voice command that reads the screen still finds it. -->
    <button
      bind:this={readEl}
      type="button"
      {disabled}
      class="group -mx-1 inline-flex min-h-8 max-w-full items-center gap-2 rounded-ui px-1 text-start transition-colors duration-fast hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 max-sm:min-h-11 touch:min-h-11 {startOn ===
      'manual'
        ? 'cursor-default'
        : 'cursor-text'}"
      on:click={onReadClick}
      on:dblclick={onReadDblclick}
      on:keydown={onReadKeydown}
    >
      <span class="min-w-0 {multiline ? 'whitespace-pre-wrap break-words' : 'truncate'}" dir="auto">
        {#if display}{display}{:else}<span class="text-ink-faint">{placeholder}</span>{/if}
      </span>
      <span class="sr-only">, {editLabel}{label ? ` ${label}` : ''}</span>
      {#if startOn !== 'manual'}
        <svg
          class="h-3.5 w-3.5 shrink-0 text-ink-soft opacity-0 transition-opacity duration-fast group-hover:opacity-100 group-focus-visible:opacity-100 touch:opacity-100"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 20h4L19 9l-4-4L4 16v4Z"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      {/if}
    </button>
  {/if}
</div>

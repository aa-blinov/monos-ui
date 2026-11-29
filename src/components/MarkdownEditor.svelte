<script context="module">
  let counter = 0;

  const DEFAULT_LABELS = {
    toolbar: 'Formatting',
    bold: 'Bold',
    italic: 'Italic',
    code: 'Code',
    link: 'Link',
    heading: 'Heading',
    bullet: 'Bulleted list',
    numbered: 'Numbered list',
    quote: 'Quote',
    codeblock: 'Code block',
    write: 'Write',
    preview: 'Preview',
    emptyPreview: 'Nothing to preview',
  };
</script>

<script>
  /**
   * A Markdown field with a formatting toolbar. The buttons wrap or prefix the
   * selection (bold, italic, code, link, heading, lists, quote, code block),
   * so the text stays plain Markdown that a person can also type by hand.
   *
   * Keys: mod+B, mod+I and mod+K format; Enter continues a list or a quote and
   * ends it on an empty item; Tab and Shift+Tab move list items in and out.
   * Tab outside a list still leaves the field. Edits go through the browser's
   * own text insertion, so undo and redo keep working.
   *
   * With `render(markdown)` the field gets Write and Preview tabs and the
   * preview shows the returned HTML in `Prose`. The kit does not parse
   * Markdown and does not sanitize: `render` must return safe HTML (run its
   * output through a sanitizer such as DOMPurify).
   *
   * `labels` renames the buttons and tabs: toolbar, bold, italic, code, link,
   * heading, bullet, numbered, quote, codeblock, write, preview, emptyPreview.
   * `name` sends the Markdown with a form, from either tab.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { logicalKey, shortcutKeys } from '../floating.js';
  import { shortcutMatcher } from '../shortcuts.js';
  import {
    continueList,
    indentList,
    insertLink,
    replacement,
    toggleCodeBlock,
    toggleLinePrefix,
    toggleWrap,
  } from '../markdown-edit.js';
  import EditorIcon from './internal/EditorIcon.svelte';
  import IconButton from './IconButton.svelte';
  import Prose from './Prose.svelte';
  import Toolbar from './Toolbar.svelte';

  export let value = '';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let name = '';
  export let placeholder = '';
  export let rows = 8;
  export let disabled = false;
  export let required = false;
  export let render = null;
  export let labels = {};

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const fallbackId = `ui-markdown-${uid}`;
  $: fieldId = id || fallbackId;
  $: text = { ...DEFAULT_LABELS, ...labels };
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let area;
  let mode = 'write';
  let previewHtml = '';
  $: if (!render && mode !== 'write') mode = 'write';

  const isBold = shortcutMatcher('mod+b');
  const isItalic = shortcutMatcher('mod+i');
  const isLink = shortcutMatcher('mod+k');

  const actions = [
    { id: 'bold', shortcut: 'mod+b', run: (state) => toggleWrap(state, '**') },
    { id: 'italic', shortcut: 'mod+i', run: (state) => toggleWrap(state, '_') },
    { id: 'code', run: (state) => toggleWrap(state, '`') },
    { id: 'link', shortcut: 'mod+k', run: (state) => insertLink(state) },
    { id: 'heading', separator: true, run: (state) => toggleLinePrefix(state, '## ') },
    { id: 'bullet', run: (state) => toggleLinePrefix(state, '- ') },
    { id: 'numbered', run: (state) => toggleLinePrefix(state, '1. ') },
    { id: 'quote', run: (state) => toggleLinePrefix(state, '> ') },
    { id: 'codeblock', run: (state) => toggleCodeBlock(state) },
  ];

  function tipFor(action) {
    const name = text[action.id];
    return action.shortcut ? `${name} (${shortcutKeys(action.shortcut).join('+')})` : name;
  }

  /**
   * Writes an edit through the browser's text insertion, so it joins the undo
   * history; jsdom and old engines without it get the range set directly.
   */
  function apply(next) {
    if (!next || !area) return false;
    const change = replacement(area.value, next.text);
    area.focus();
    area.setSelectionRange(change.from, change.to);
    let inserted = false;
    try {
      inserted =
        typeof document.execCommand === 'function' &&
        document.execCommand('insertText', false, change.insert) &&
        area.value === next.text;
    } catch {
      inserted = false;
    }
    if (!inserted) {
      area.setRangeText(change.insert, change.from, change.to, 'end');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    }
    value = area.value;
    area.setSelectionRange(next.start, next.end);
    return true;
  }

  function state() {
    return { text: area.value, start: area.selectionStart, end: area.selectionEnd };
  }

  function run(action) {
    if (disabled || !area) return;
    apply(action.run(state()));
  }

  function onKeydown(event) {
    if (disabled || event.isComposing) return;
    let next = null;
    if (isBold(event)) next = toggleWrap(state(), '**');
    else if (isItalic(event)) next = toggleWrap(state(), '_');
    else if (isLink(event)) next = insertLink(state());
    else if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.metaKey && !event.ctrlKey) {
      next = continueList(state());
    } else if (event.key === 'Tab' && !event.altKey && !event.metaKey && !event.ctrlKey) {
      next = indentList(state(), event.shiftKey);
    }
    if (!next) return;
    event.preventDefault();
    apply(next);
  }

  function onInput() {
    value = area.value;
    dispatch('input', value);
  }

  // A toolbar press must not pull focus and the selection out of the text.
  function keepSelection(event) {
    if (event.target.closest('button')) event.preventDefault();
  }

  async function show(next) {
    if (next === mode) return;
    mode = next;
    if (mode === 'preview') {
      previewHtml = render ? String(render(value) ?? '') : '';
    } else {
      await tick();
      area?.focus();
    }
    dispatch('mode', mode);
  }

  function onTabKeydown(event) {
    const key = logicalKey(event);
    if (key === 'ArrowRight' || key === 'ArrowLeft' || key === 'Home' || key === 'End') {
      event.preventDefault();
      const next = key === 'Home' ? 'write' : key === 'End' ? 'preview' : mode === 'write' ? 'preview' : 'write';
      show(next);
      tick().then(() => document.getElementById(`${fieldId}-tab-${next}`)?.focus());
    }
  }
</script>

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
      >{label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}</label
    >
  {/if}
  <div
    class="overflow-hidden rounded-ui border bg-surface transition-colors duration-fast focus-within:border-ink {error
      ? 'border-danger focus-within:border-danger'
      : 'border-line-control'} {disabled ? 'opacity-50' : ''}"
  >
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-canvas px-1 py-1">
      {#if render}
        <div role="tablist" aria-label={label || undefined} class="flex items-center gap-0.5">
          {#each ['write', 'preview'] as tab (tab)}
            <button
              type="button"
              role="tab"
              id="{fieldId}-tab-{tab}"
              aria-selected={mode === tab}
              aria-controls="{fieldId}-panel-{tab}"
              tabindex={mode === tab ? 0 : -1}
              class="min-h-7 rounded-ui px-2.5 text-xs uppercase tracking-widest transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 {mode ===
              tab
                ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:outline-[Highlight]'
                : 'text-ink-soft hover:text-ink'}"
              on:click={() => show(tab)}
              on:keydown={onTabKeydown}>{text[tab]}</button
            >
          {/each}
        </div>
      {/if}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div class="min-w-0" hidden={mode !== 'write'} on:mousedown={keepSelection}>
        <Toolbar label={text.toolbar} variant="plain" class="!gap-0.5">
          {#each actions as action (action.id)}
            {#if action.separator}
              <span role="separator" aria-orientation="vertical" class="mx-1 h-4 w-px bg-line"></span>
            {/if}
            <IconButton
              label={text[action.id]}
              tooltipText={tipFor(action)}
              variant="ghost"
              size="sm"
              {disabled}
              on:click={() => run(action)}
            >
              <EditorIcon name={action.id} />
            </IconButton>
          {/each}
        </Toolbar>
      </div>
    </div>

    <div
      id="{fieldId}-panel-write"
      role={render ? 'tabpanel' : undefined}
      aria-labelledby={render ? `${fieldId}-tab-write` : undefined}
      hidden={mode !== 'write'}
    >
      <textarea
        bind:this={area}
        id={fieldId}
        {name}
        {placeholder}
        {rows}
        {disabled}
        {required}
        {value}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        spellcheck="true"
        dir="auto"
        class="block w-full resize-y bg-transparent px-3 py-2 font-mono text-sm leading-relaxed text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        on:input={onInput}
        on:keydown={onKeydown}
        on:change
        on:focus
        on:blur
      ></textarea>
    </div>
    {#if render}
      <div
        id="{fieldId}-panel-preview"
        role="tabpanel"
        tabindex="0"
        aria-labelledby="{fieldId}-tab-preview"
        hidden={mode !== 'preview'}
        class="overflow-auto px-3 py-2 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
        style="min-height: {rows * 1.625 + 1}rem"
      >
        {#if mode === 'preview'}
          {#if previewHtml.trim()}
            <Prose>{@html previewHtml}</Prose>
          {:else}
            <p class="text-sm text-ink-faint">{text.emptyPreview}</p>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

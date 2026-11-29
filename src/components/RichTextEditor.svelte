<script context="module">
  let counter = 0;

  const DEFAULT_LABELS = {
    toolbar: 'Formatting',
    bold: 'Bold',
    italic: 'Italic',
    code: 'Code',
    link: 'Link',
    h2: 'Heading',
    h3: 'Subheading',
    bullet: 'Bulleted list',
    numbered: 'Numbered list',
    quote: 'Quote',
    linkAddress: 'Address',
    applyLink: 'Apply',
    removeLink: 'Remove link',
    invalidLink: 'Use an http, https or mailto address',
  };
</script>

<script>
  /**
   * A small rich text field: bold, italic, inline code, links, two heading
   * levels, bulleted and numbered lists and quotes. Nothing else, on purpose:
   * the browser's editing commands are reliable for this set and erratic past
   * it. There are no tables, pictures, colours or alignment.
   *
   * `value` is HTML. What the field reports, and what it accepts from a
   * paste or from the host, goes through the same cleaner: only the tags
   * above survive, attributes are dropped, and a link keeps an http, https or
   * mailto address only. Clean it again where you store it; the cleaner runs
   * in the browser and is no substitute for one on the server.
   *
   * The toolbar's pressed states follow the selection. mod+B, mod+I and mod+K
   * format; a link is edited in a small popover with an address field. Undo
   * follows the browser, which keeps most but not every toolbar change.
   *
   * `labels` renames the controls: toolbar, bold, italic, code, link, h2, h3,
   * bullet, numbered, quote, linkAddress, applyLink, removeLink, invalidLink.
   * `name` sends the HTML with a form.
   */
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { shortcutKeys } from '../floating.js';
  import { shortcutMatcher } from '../shortcuts.js';
  import { safeHref, sanitizeHtml, textToHtml } from '../rich-text.js';
  import Button from './Button.svelte';
  import EditorIcon from './internal/EditorIcon.svelte';
  import IconButton from './IconButton.svelte';
  import Popover from './Popover.svelte';
  import Toolbar from './Toolbar.svelte';

  export let value = '';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let name = '';
  export let placeholder = '';
  export let minHeight = '10rem';
  export let disabled = false;
  export let required = false;
  export let labels = {};

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const fallbackId = `ui-richtext-${uid}`;
  $: fieldId = id || fallbackId;
  $: labelId = `${fieldId}-label`;
  $: text = { ...DEFAULT_LABELS, ...labels };
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let editor;
  let reported = null;
  let empty = true;
  let saved = null;
  let active = {};
  let linkOpen = false;
  let linkUrl = '';
  let linkError = '';
  let linkField;

  const isBold = shortcutMatcher('mod+b');
  const isItalic = shortcutMatcher('mod+i');
  const isLink = shortcutMatcher('mod+k');

  const marks = [{ id: 'bold', shortcut: 'mod+b' }, { id: 'italic', shortcut: 'mod+i' }, { id: 'code' }];
  const blocks = [
    { id: 'h2', separator: true },
    { id: 'h3' },
    { id: 'bullet', separator: true },
    { id: 'numbered' },
    { id: 'quote' },
  ];

  function tipFor(item) {
    return item.shortcut ? `${text[item.id]} (${shortcutKeys(item.shortcut).join('+')})` : text[item.id];
  }

  // A value from the host is cleaned and written in; the field's own report is not written back,
  // which would move the caret to the start on every keystroke.
  $: if (editor && value !== reported) load(value);

  function load(html) {
    const clean = sanitizeHtml(html || '');
    editor.innerHTML = clean;
    reported = clean;
    if (value !== clean) value = clean;
    empty = !editor.textContent.trim() && !editor.querySelector('li');
  }

  function report() {
    const clean = sanitizeHtml(editor.innerHTML);
    empty = !editor.textContent.trim() && !editor.querySelector('li');
    if (clean === reported) return;
    reported = clean;
    value = clean;
    dispatch('input', value);
  }

  function inside(node) {
    return !!editor && !!node && (node === editor || editor.contains(node));
  }

  function closest(tag) {
    const selection = document.getSelection();
    let node = selection?.anchorNode;
    if (!inside(node)) return null;
    if (node.nodeType === 3) node = node.parentNode;
    const found = node.closest(tag);
    return found && editor.contains(found) ? found : null;
  }

  function query(command) {
    try {
      return document.queryCommandState(command);
    } catch {
      return false;
    }
  }

  function refresh() {
    const selection = document.getSelection();
    if (!selection || !selection.rangeCount || !inside(selection.anchorNode)) return;
    saved = selection.getRangeAt(0).cloneRange();
    active = {
      bold: query('bold') || !!closest('strong, b'),
      italic: query('italic') || !!closest('em, i'),
      code: !!closest('code'),
      link: !!closest('a'),
      h2: !!closest('h2'),
      h3: !!closest('h3'),
      bullet: !!closest('ul'),
      numbered: !!closest('ol'),
      quote: !!closest('blockquote'),
    };
  }

  function restore() {
    editor.focus();
    if (!saved) return;
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(saved);
  }

  function exec(command, argument = null) {
    try {
      return document.execCommand(command, false, argument);
    } catch {
      return false;
    }
  }

  function escape(value) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function toggleCode() {
    const code = closest('code');
    if (code) {
      // Out of code: the words stay, the mark goes.
      code.replaceWith(...code.childNodes);
      return;
    }
    const selection = document.getSelection();
    const words = selection.toString();
    if (!words) return;
    exec('insertHTML', `<code>${escape(words)}</code>`);
  }

  function toggleBlock(tag) {
    exec('formatBlock', closest(tag) ? '<p>' : `<${tag}>`);
  }

  function run(id) {
    if (disabled || !editor) return;
    restore();
    if (id === 'bold' || id === 'italic') exec(id);
    else if (id === 'code') toggleCode();
    else if (id === 'h2' || id === 'h3') toggleBlock(id);
    else if (id === 'quote') toggleBlock('blockquote');
    else if (id === 'bullet') exec('insertUnorderedList');
    else if (id === 'numbered') exec('insertOrderedList');
    report();
    refresh();
  }

  async function openLink() {
    if (disabled) return;
    refresh();
    linkUrl = closest('a')?.getAttribute('href') || '';
    linkError = '';
    linkOpen = true;
    await tick();
    linkField?.focus();
    linkField?.select();
  }

  function applyLink() {
    const href = safeHref(linkUrl);
    if (!href) {
      linkError = text.invalidLink;
      linkField?.focus();
      return;
    }
    restore();
    const selection = document.getSelection();
    if (selection.isCollapsed && !closest('a')) exec('insertHTML', `<a href="${escape(href)}">${escape(href)}</a>`);
    else exec('createLink', href);
    linkOpen = false;
    report();
    refresh();
  }

  function removeLink() {
    restore();
    const anchor = closest('a');
    if (anchor) {
      const range = document.createRange();
      range.selectNodeContents(anchor);
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    exec('unlink');
    linkOpen = false;
    report();
    refresh();
  }

  function onLinkKeydown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyLink();
    }
  }

  function onKeydown(event) {
    if (disabled || event.isComposing) return;
    let id = null;
    if (isBold(event)) id = 'bold';
    else if (isItalic(event)) id = 'italic';
    else if (isLink(event)) {
      event.preventDefault();
      event.stopPropagation();
      openLink();
      return;
    }
    if (!id) return;
    event.preventDefault();
    run(id);
  }

  function insertClean(html) {
    const clean = sanitizeHtml(html);
    if (clean) exec('insertHTML', clean);
    report();
  }

  // Whatever is pasted or dropped is cleaned first; a page's styles, scripts and images never get in.
  function onPaste(event) {
    if (disabled) return;
    const data = event.clipboardData;
    if (!data) return;
    event.preventDefault();
    const html = data.getData('text/html');
    insertClean(html || textToHtml(data.getData('text/plain')));
  }

  function onDrop(event) {
    const data = event.dataTransfer;
    if (!data) return;
    event.preventDefault();
    if (disabled) return;
    const html = data.getData('text/html');
    const plain = data.getData('text/plain');
    if (!html && !plain) return;
    const point = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    if (point) {
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(point);
    }
    insertClean(html || textToHtml(plain));
  }

  function onSelectionChange() {
    refresh();
  }

  onMount(() => {
    // Paragraphs and semantic tags, not <div> lines and inline styles.
    exec('defaultParagraphSeparator', 'p');
    exec('styleWithCSS', false);
    load(value);
    document.addEventListener('selectionchange', onSelectionChange);
  });

  onDestroy(() => {
    if (typeof document !== 'undefined') document.removeEventListener('selectionchange', onSelectionChange);
  });
</script>

<div class={className}>
  {#if label}
    <span id={labelId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
      >{label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}</span
    >
  {/if}
  <div
    class="rounded-ui border bg-surface transition-colors duration-fast focus-within:border-ink {error
      ? 'border-danger focus-within:border-danger'
      : 'border-line-control'} {disabled ? 'opacity-50' : ''}"
  >
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class="rounded-t-ui border-b border-line bg-canvas px-1 py-1"
      on:mousedown={(event) => {
        // A toolbar press keeps the selection in the text.
        if (event.target.closest('button') && !event.target.closest('[role="dialog"]')) event.preventDefault();
      }}
    >
      <Toolbar label={text.toolbar} variant="plain" class="!gap-0.5">
        {#each marks as item (item.id)}
          <IconButton
            label={text[item.id]}
            tooltipText={tipFor(item)}
            variant="ghost"
            size="sm"
            pressed={!!active[item.id]}
            {disabled}
            on:click={() => run(item.id)}
          >
            <EditorIcon name={item.id} />
          </IconButton>
        {/each}
        <Popover label={text.link} bind:open={linkOpen} width="sm">
          <svelte:fragment slot="trigger" let:triggerProps>
            <IconButton
              label={text.link}
              tooltipText={`${text.link} (${shortcutKeys('mod+k').join('+')})`}
              variant="ghost"
              size="sm"
              pressed={!!active.link}
              {disabled}
              {...triggerProps}
              on:click={() => (linkOpen ? (linkOpen = false) : openLink())}
            >
              <EditorIcon name="link" />
            </IconButton>
          </svelte:fragment>
          <div class="space-y-3 p-3">
            <div>
              <label for="{fieldId}-link" class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft"
                >{text.linkAddress}</label
              >
              <input
                bind:this={linkField}
                bind:value={linkUrl}
                id="{fieldId}-link"
                type="url"
                inputmode="url"
                dir="ltr"
                autocomplete="url"
                placeholder="https://"
                aria-invalid={linkError ? 'true' : undefined}
                aria-describedby={linkError ? `${fieldId}-link-error` : undefined}
                class="h-8 w-full rounded-ui border border-line-control bg-surface px-2 text-sm text-ink outline-none focus:border-ink"
                on:keydown={onLinkKeydown}
              />
              {#if linkError}
                <p id="{fieldId}-link-error" class="mt-1.5 text-xs text-danger-text"><bdi>{linkError}</bdi></p>
              {/if}
            </div>
            <div class="flex flex-wrap justify-end gap-2">
              {#if active.link}
                <Button variant="ghost" size="sm" on:click={removeLink}>{text.removeLink}</Button>
              {/if}
              <Button size="sm" on:click={applyLink}>{text.applyLink}</Button>
            </div>
          </div>
        </Popover>
        {#each blocks as item (item.id)}
          {#if item.separator}
            <span role="separator" aria-orientation="vertical" class="mx-1 h-4 w-px bg-line"></span>
          {/if}
          <IconButton
            label={text[item.id]}
            tooltipText={tipFor(item)}
            variant="ghost"
            size="sm"
            pressed={!!active[item.id]}
            {disabled}
            on:click={() => run(item.id)}
          >
            <EditorIcon name={item.id} />
          </IconButton>
        {/each}
      </Toolbar>
    </div>
    <div class="relative">
      <div
        bind:this={editor}
        id={fieldId}
        role="textbox"
        tabindex={disabled ? -1 : 0}
        aria-multiline="true"
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={describedBy}
        aria-invalid={error ? 'true' : undefined}
        aria-required={required ? 'true' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
        aria-placeholder={placeholder || undefined}
        contenteditable={disabled ? 'false' : 'true'}
        spellcheck="true"
        class="ui-prose ui-richtext max-w-none overflow-auto px-3 py-2 outline-none"
        style="min-height: {minHeight}"
        on:input={report}
        on:keydown={onKeydown}
        on:keyup={refresh}
        on:mouseup={refresh}
        on:paste={onPaste}
        on:drop={onDrop}
        on:focus
        on:blur
      ></div>
      {#if empty && placeholder}
        <p class="pointer-events-none absolute start-3 top-2 text-sm text-ink-faint" aria-hidden="true">
          {placeholder}
        </p>
      {/if}
    </div>
  </div>
  {#if name}
    <input type="hidden" {name} {value} />
  {/if}
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

<style>
  /* A link in the field is a link to edit, not to follow: the pointer stays a caret. */
  :global(.ui-richtext a) {
    cursor: text;
  }
</style>

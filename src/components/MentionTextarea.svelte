<script context="module">
  let counter = 0;

  // The styles that decide where a character lands. A hidden copy of the
  // textarea with these values wraps its text the same way, so a marker span in
  // it sits where the caret would.
  const MIRRORED = [
    'boxSizing',
    'width',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'fontStyle',
    'fontVariant',
    'fontWeight',
    'fontStretch',
    'fontSize',
    'fontFamily',
    'lineHeight',
    'textAlign',
    'textTransform',
    'textIndent',
    'letterSpacing',
    'wordSpacing',
    'tabSize',
  ];

  /** Where character `index` of a textarea starts, relative to the textarea's offset parent, or null without layout. */
  function caretPoint(textarea, index) {
    if (typeof document === 'undefined' || !textarea.offsetWidth) return null;
    const style = getComputedStyle(textarea);
    const mirror = document.createElement('div');
    for (const property of MIRRORED) mirror.style[property] = style[property];
    Object.assign(mirror.style, {
      position: 'absolute',
      visibility: 'hidden',
      top: '0',
      left: '-9999px',
      overflow: 'hidden',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
    });
    mirror.textContent = textarea.value.slice(0, index);
    const marker = document.createElement('span');
    // A marker needs a glyph to have a box, even at the end of the text.
    marker.textContent = textarea.value.slice(index) || '.';
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5 || 20;
    const point = {
      left: textarea.offsetLeft + marker.offsetLeft - textarea.scrollLeft,
      top: textarea.offsetTop + marker.offsetTop - textarea.scrollTop,
      lineHeight,
    };
    mirror.remove();
    return point;
  }
</script>

<script>
  /**
   * A textarea that completes `[[note links]]`, `#tags` and `@people` as they
   * are typed. When the caret follows a trigger, a list opens at the trigger
   * with what `suggest(kind, query)` returns (an array or a promise of one, of
   * `{ value, label, description? }`). ArrowUp/Down move, Enter or Tab insert
   * the token, Escape closes the list and leaves the text alone.
   *
   * The textarea stays a textbox: it names the list through `aria-controls` and
   * the active row through `aria-activedescendant`, and a polite region says
   * how many suggestions there are, because the list changes under a field that
   * keeps focus.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { fuzzyMatch, markRanges } from '../floating.js';
  import { pop } from '../motion.js';

  export let value = '';
  export let label = '';
  export let hint = '';
  export let error = '';
  export let placeholder = '';
  export let rows = 4;
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;
  export let id = '';
  export let name = '';
  export let triggers = [
    { char: '[[', close: ']]', kind: 'link' },
    { char: '#', kind: 'tag' },
    { char: '@', kind: 'person' },
  ];
  export let suggest = () => [];
  export let limit = 8;
  export let emptyLabel = 'No suggestions';
  export let loadingLabel = 'Loading';
  export let listLabel = (kind) => ({ link: 'Notes', tag: 'Tags', person: 'People' })[kind] || 'Suggestions';
  export let countLabel = (count) => (count === 1 ? '1 suggestion' : `${count} suggestions`);

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-mention-${++counter}`;
  $: fieldId = id || fallbackId;
  $: listId = `${fieldId}-list`;
  $: describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  let textareaEl;
  let wrapper;
  // { trigger, start, end, query }: the trigger at `start` and the query up to the caret at `end`.
  let active = null;
  let raw = [];
  let rawKind = '';
  let loading = false;
  let highlighted = 0;
  let request = 0;
  // The trigger position Escape dismissed; the list stays shut until the caret leaves that token.
  let dismissed = -1;
  let placement = null;

  // A longer trigger is tried first, so `[[` is never read as two characters of something shorter.
  $: ordered = [...triggers].sort((a, b) => b.char.length - a.char.length);

  $: results = (() => {
    if (!active) return [];
    const scored = [];
    raw.forEach((item, order) => {
      const label = String(item.label ?? item.value);
      const match = fuzzyMatch(active.query, label);
      if (match) scored.push({ item, order, score: match.score, parts: markRanges(label, match.ranges) });
    });
    if (active.query.trim()) scored.sort((a, b) => b.score - a.score || a.order - b.order);
    return scored.slice(0, limit);
  })();
  $: open = Boolean(active);
  $: if (highlighted >= results.length) highlighted = Math.max(0, results.length - 1);
  $: activeId = open && results.length ? `${fieldId}-option-${highlighted}` : undefined;
  $: announcement = !open ? '' : results.length ? countLabel(results.length) : loading ? loadingLabel : emptyLabel;

  function find(text, caret) {
    const before = text.slice(0, caret);
    let best = null;
    for (const trigger of ordered) {
      const at = before.lastIndexOf(trigger.char);
      if (at < 0 || (best && at <= best.start)) continue;
      const query = before.slice(at + trigger.char.length);
      if (/[\n\r]/.test(query) || query.length > 60) continue;
      // A one-character trigger needs a word boundary, so `C#` and `name@host` stay text.
      if (trigger.char.length === 1 && at > 0 && !/[\s([{"']/.test(before[at - 1])) continue;
      if (trigger.close) {
        if (query.includes(trigger.close) || /[[\]]/.test(query)) continue;
      } else if (/\s/.test(query)) continue;
      best = { trigger, start: at, end: caret, query };
    }
    return best;
  }

  function detect() {
    if (!textareaEl || disabled) return;
    const { selectionStart, selectionEnd } = textareaEl;
    const found = selectionStart === selectionEnd ? find(textareaEl.value, selectionStart) : null;
    if (!found) {
      dismissed = -1;
      close();
      return;
    }
    if (found.start === dismissed) {
      close();
      return;
    }
    const reopened = !active || active.start !== found.start || active.trigger !== found.trigger;
    const changed = reopened || active.query !== found.query;
    active = found;
    if (reopened) highlighted = 0;
    if (changed) load(found.trigger.kind, found.query);
    if (reopened) void place();
  }

  function load(kind, query) {
    const id = ++request;
    if (kind !== rawKind) {
      raw = [];
      rawKind = kind;
    }
    let answer;
    try {
      answer = suggest(kind, query);
    } catch {
      answer = [];
    }
    if (answer && typeof answer.then === 'function') {
      // What came back for the last query stays on screen, filtered by the new one, until the answer lands.
      loading = true;
      answer.then(
        (items) => {
          if (id !== request) return;
          raw = Array.isArray(items) ? items : [];
          loading = false;
        },
        () => {
          if (id !== request) return;
          raw = [];
          loading = false;
        },
      );
    } else {
      raw = Array.isArray(answer) ? answer : [];
      loading = false;
    }
  }

  async function place() {
    await tick();
    if (!active || !textareaEl || !wrapper) return;
    const point = caretPoint(textareaEl, active.start);
    if (!point) {
      placement = null;
      return;
    }
    const width = Math.min(288, wrapper.clientWidth);
    const left = Math.max(0, Math.min(point.left, wrapper.clientWidth - width));
    const below = point.top + point.lineHeight + 4;
    const rect = wrapper.getBoundingClientRect();
    // A list that would run off the bottom of the window opens above the line instead.
    const above = rect.top + below + 232 > window.innerHeight && rect.top + point.top - 232 > 0;
    placement = above ? { left, bottom: wrapper.clientHeight - point.top + 4 } : { left, top: below };
  }

  function close() {
    active = null;
    loading = false;
    request += 1;
  }

  async function insert(result) {
    if (!active || !result) return;
    const { trigger, start, end } = active;
    const text = textareaEl.value;
    let to = end;
    // An editor that typed the closing brackets for the person leaves them after the caret; they are part of the token.
    if (trigger.close && text.slice(to).startsWith(trigger.close)) to += trigger.close.length;
    const token = `${trigger.char}${result.item.value}${trigger.close || ''}`;
    const space = /^\s/.test(text.slice(to)) ? '' : ' ';
    value = text.slice(0, start) + token + space + text.slice(to);
    const caret = start + token.length + space.length;
    close();
    dismissed = -1;
    dispatch('mention', { kind: trigger.kind, item: result.item });
    await tick();
    textareaEl.focus();
    textareaEl.setSelectionRange(caret, caret);
  }

  function onInput(event) {
    value = event.currentTarget.value;
    detect();
  }

  function onKeydown(event) {
    if (!open || event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!results.length) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      highlighted = (highlighted + step + results.length) % results.length;
      void tick().then(() =>
        document.getElementById(`${fieldId}-option-${highlighted}`)?.scrollIntoView?.({ block: 'nearest' }),
      );
    } else if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
      if (!results.length) return;
      event.preventDefault();
      void insert(results[highlighted]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      // The list closes alone; a Modal or Popover around the field stays open.
      event.stopPropagation();
      dismissed = active.start;
      close();
    }
  }

  function onKeyup(event) {
    // Moving the caret by key can step into or out of a token without any input.
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) detect();
  }

  function onBlur(event) {
    if (wrapper?.contains(event.relatedTarget)) return;
    close();
  }

  function onWindowPointerDown(event) {
    if (open && wrapper && !wrapper.contains(event.target)) close();
  }

  $: shape =
    variant === 'boxed'
      ? `rounded-ui border bg-surface px-3 py-2 ${error ? 'border-danger focus:border-danger focus:shadow-[0_0_0_1px_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)]'}`
      : `border-b bg-transparent px-1 py-2 ${error ? 'border-danger focus:border-danger focus:shadow-[0_1px_0_0_var(--ui-danger)]' : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}`;
</script>

<svelte:window on:pointerdown={onWindowPointerDown} />

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">
      {label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}
    </label>
  {/if}
  <div class="relative" bind:this={wrapper}>
    <textarea
      bind:this={textareaEl}
      id={fieldId}
      {name}
      {placeholder}
      {rows}
      {disabled}
      {required}
      {value}
      aria-autocomplete="list"
      aria-controls={open ? listId : undefined}
      aria-activedescendant={activeId}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      class="block w-full resize-y text-sm text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-50 {shape}"
      on:input={onInput}
      on:keydown={onKeydown}
      on:keyup={onKeyup}
      on:click={detect}
      on:blur={onBlur}
      on:focus
      on:change
    ></textarea>
    {#if open && active}
      <div
        in:pop={{ side: placement?.bottom !== undefined ? 'top' : 'bottom' }}
        out:pop
        class="absolute z-menu w-72 max-w-full overflow-hidden rounded-ui border border-line bg-canvas shadow-overlay {placement
          ? ''
          : 'start-0 top-full mt-1'}"
        style={placement
          ? `left:${placement.left}px;${placement.top !== undefined ? `top:${placement.top}px` : `bottom:${placement.bottom}px`}`
          : undefined}
        on:mousedown|preventDefault
        role="presentation"
      >
        <ul id={listId} role="listbox" aria-label={listLabel(active.trigger.kind)} class="max-h-56 overflow-y-auto p-1">
          {#each results as result, index (result.item.value)}
            <!-- The keys belong to the textarea, which names this row through aria-activedescendant. -->
            <!-- svelte-ignore a11y-click-events-have-key-events -->
            <li
              id="{fieldId}-option-{index}"
              role="option"
              aria-selected={index === highlighted}
              class="flex min-h-8 cursor-pointer items-center gap-2 rounded-ui px-3 py-1 text-sm transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 {index ===
              highlighted
                ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
                : 'text-ink-soft'}"
              on:pointerdown|preventDefault
              on:pointermove={() => (highlighted = index)}
              on:click={() => insert(result)}
            >
              {#if active.trigger.char.length === 1}
                <span class="shrink-0 text-ink-faint" aria-hidden="true">{active.trigger.char}</span>
              {/if}
              <span class="min-w-0 flex-1 truncate" dir="auto">
                {#each result.parts as part}{#if part.mark}<mark
                      class="bg-transparent font-bold text-ink underline decoration-accent decoration-2 underline-offset-[3px]"
                      >{part.text}</mark
                    >{:else}{part.text}{/if}{/each}
              </span>
              {#if result.item.description}
                <span class="hidden shrink-0 truncate text-xs text-ink-faint sm:inline" dir="auto"
                  >{result.item.description}</span
                >
              {/if}
            </li>
          {/each}
        </ul>
        {#if !results.length}
          <p class="px-4 py-2 text-xs text-ink-faint" aria-hidden="true">{loading ? loadingLabel : emptyLabel}</p>
        {/if}
      </div>
    {/if}
  </div>
  <p class="sr-only" role="status" aria-live="polite">{announcement}</p>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

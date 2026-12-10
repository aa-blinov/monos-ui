<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * One place to find and run anything. A search field over a grouped list of
   * commands; the field keeps focus and the active row is named through
   * `aria-activedescendant`, so Tab never leaves the palette.
   *
   * Items are data: `{ value, label, group?, hint?, icon?, shortcut?, keywords?, disabled? }`.
   * `shortcut` is written as `mod+shift+p` and drawn with the platform's symbols.
   * `hotkey` opens the palette from anywhere on the page; pass '' to leave the
   * key to the host.
   *
   * Keyboard: ArrowUp/Down move, Ctrl+Home/End jump (plain Home/End stay with
   * the text), Enter runs, Escape closes. Tab stays inside the palette.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { TABBABLE, fuzzyMatch, markRanges, parseShortcut, portal, shortcutKeys } from '../floating.js';
  import { fade, rise } from '../motion.js';
  import { closeOverlay, isTopModal, isTopOverlay, openOverlay } from '../overlay-stack.js';
  import { scrollLock } from '../scroll-lock.js';

  export let open = false;
  export let items = [];
  export let label = 'Command palette';
  export let placeholder = 'Type a command or search';
  export let emptyLabel = 'Nothing matches';
  export let hotkey = 'mod+k';
  export let closeOnSelect = true;
  export let query = '';
  export let limit = 50;
  export let closeLabel = 'Close';
  export let escapeLabel = 'Esc';
  export let keyLabels = {};
  export let resultsLabel = 'Results';
  export let countLabel = (count) => (count === 1 ? '1 result' : `${count} results`);

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = `ui-command-${++counter}`;
  const listId = `${uid}-list`;
  const token = {};
  let inputEl;
  let listEl;
  let panelEl;
  let active = 0;
  let lastFocused = null;
  let wasOpen = false;

  $: matchesHotkey = parseShortcut(hotkey);

  $: results = (() => {
    const scored = [];
    items.forEach((item, order) => {
      const byLabel = fuzzyMatch(query, item.label);
      const byKeyword = query && !byLabel ? fuzzyMatch(query, [item.group, ...(item.keywords || [])].join(' ')) : null;
      if (!byLabel && !byKeyword) return;
      scored.push({
        item,
        order,
        score: byLabel ? byLabel.score : byKeyword.score / 2,
        parts: markRanges(String(item.label), byLabel ? byLabel.ranges : []),
      });
    });
    // Without a query the host's order is the order; with one, the best match leads.
    if (query.trim()) scored.sort((a, b) => b.score - a.score || a.order - b.order);
    return scored.slice(0, limit);
  })();

  // Groups follow the best result, so the strongest match is never buried under an earlier group.
  $: groups = (() => {
    const map = new Map();
    for (const result of results) {
      const key = result.item.group || '';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(result);
    }
    return [...map.entries()];
  })();

  $: flat = groups.flatMap(([, rows]) => rows);
  // A new result list starts from its first runnable row.
  $: (flat, (active = firstEnabled(0, 1)));
  $: activeId = flat[active] ? `${uid}-option-${active}` : undefined;

  function firstEnabled(start, direction) {
    if (!flat?.length) return 0;
    for (let step = 0; step < flat.length; step += 1) {
      const index = (start + step * direction + flat.length) % flat.length;
      if (!flat[index].item.disabled) return index;
    }
    return 0;
  }

  async function activate() {
    lastFocused = document.activeElement;
    await tick();
    inputEl?.focus();
    inputEl?.select();
  }

  function deactivate() {
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    lastFocused = null;
  }

  $: if (typeof document !== 'undefined') {
    if (open && !wasOpen) {
      wasOpen = true;
      openOverlay(token, { modal: true });
      void activate();
    } else if (!open && wasOpen) {
      wasOpen = false;
      closeOverlay(token);
      deactivate();
    }
  }

  onDestroy(() => {
    closeOverlay(token);
    if (wasOpen) deactivate();
  });

  function close() {
    open = false;
    query = '';
    dispatch('close');
  }

  function run(result) {
    if (!result || result.item.disabled) return;
    dispatch('select', result.item);
    if (closeOnSelect) close();
  }

  async function move(index) {
    active = index;
    await tick();
    listEl?.querySelector(`#${uid}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }

  function onKeydown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      void move(firstEnabled(active + 1, 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      void move(firstEnabled(active - 1, -1));
    } else if (event.key === 'Home' && event.ctrlKey) {
      event.preventDefault();
      void move(firstEnabled(0, 1));
    } else if (event.key === 'End' && event.ctrlKey) {
      event.preventDefault();
      void move(firstEnabled(flat.length - 1, -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(flat[active]);
    }
  }

  function visible(element) {
    if (element.offsetParent !== null || element === document.activeElement) return true;
    if (typeof element.checkVisibility === 'function') {
      return element.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
    }
    for (let node = element; node; node = node.parentElement) {
      if (node.hidden) return false;
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }

  function focusables() {
    if (!panelEl) return [];
    return [...panelEl.querySelectorAll(TABBABLE)].filter(visible);
  }

  function onPanelKeydown(event) {
    if (event.key === 'Escape') {
      if (event.defaultPrevented || !isTopOverlay(token)) return;
      event.preventDefault();
      // The palette closes alone; a Modal under it stays open.
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !isTopModal(token)) return;
    const all = focusables();
    if (!all.length) {
      event.preventDefault();
      panelEl?.focus();
      return;
    }
    const first = all[0];
    const last = all[all.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelEl)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onWindowKeydown(event) {
    if (!hotkey || !matchesHotkey(event)) return;
    event.preventDefault();
    if (open) close();
    else open = true;
  }

  function indexOf(result) {
    return flat.indexOf(result);
  }
</script>

<svelte:window on:keydown={onWindowKeydown} />

{#if open}
  <div
    use:portal
    use:scrollLock
    class="fixed inset-0 z-modal flex items-start justify-center px-4 pt-[12vh] max-sm:pt-4"
  >
    <button
      type="button"
      tabindex="-1"
      aria-label={closeLabel}
      class="absolute inset-0 h-full w-full cursor-default bg-scrim backdrop-blur-sm"
      in:fade
      out:fade
      on:click={close}
    ></button>
    <div
      bind:this={panelEl}
      in:rise
      out:rise
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabindex="-1"
      on:keydown={onPanelKeydown}
      class="relative z-10 flex max-h-[min(32rem,calc(100dvh-8rem))] w-full max-w-xl flex-col overflow-hidden rounded-ui border border-line bg-canvas text-ink shadow-overlay max-sm:max-h-[calc(100dvh-2rem)] {className}"
    >
      <div class="flex items-center gap-3 border-b border-line px-4">
        <svg class="h-4 w-4 shrink-0 text-ink-muted" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7" />
          <path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
        <input
          bind:this={inputEl}
          bind:value={query}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-label={label}
          autocomplete="off"
          spellcheck="false"
          {placeholder}
          class="h-12 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint max-sm:h-14 touch:h-14"
          on:keydown={onKeydown}
        />
        {#if escapeLabel}
          <span dir="ltr" class="hidden shrink-0 items-center gap-1 sm:inline-flex" aria-hidden="true">
            <kbd
              class="inline-flex min-h-6 items-center rounded-ui border border-line bg-surface px-1.5 text-whisper text-ink-faint"
              >{escapeLabel}</kbd
            >
          </span>
        {/if}
      </div>

      <div
        bind:this={listEl}
        id={listId}
        role="listbox"
        aria-label={resultsLabel}
        class="min-h-0 flex-1 overflow-y-auto p-1.5"
      >
        {#if !flat.length}
          <p class="px-3 py-10 text-center text-xs text-ink-faint" aria-hidden="true">{emptyLabel}</p>
        {/if}
        {#each groups as [group, rows] (group)}
          <div role="group" aria-label={group || undefined} class="pb-1">
            {#if group}
              <p class="px-3 pb-1 pt-2.5 text-whisper uppercase tracking-widest text-ink-faint" aria-hidden="true">
                {group}
              </p>
            {/if}
            {#each rows as result (result.order)}
              {@const index = indexOf(result)}
              <!-- The keys belong to the search field, which names this row through aria-activedescendant. -->
              <!-- svelte-ignore a11y-click-events-have-key-events a11y-interactive-supports-focus -->
              <div
                id="{uid}-option-{index}"
                role="option"
                aria-selected={index === active}
                aria-disabled={result.item.disabled ? 'true' : undefined}
                class="flex min-h-9 cursor-pointer items-center gap-3 rounded-ui px-3 text-sm transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 {index ===
                active
                  ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
                  : 'text-ink-soft'} {result.item.disabled ? 'cursor-not-allowed opacity-30' : ''}"
                on:pointermove={() => {
                  if (!result.item.disabled && active !== index) active = index;
                }}
                on:pointerdown|preventDefault
                on:click={() => run(result)}
              >
                {#if result.item.icon}
                  <svelte:component
                    this={result.item.icon}
                    size={16}
                    strokeWidth="1.7"
                    class="shrink-0 {index === active ? 'text-ink' : 'text-ink-muted'}"
                    aria-hidden="true"
                  />
                {/if}
                <span class="min-w-0 flex-1 truncate" dir="auto">
                  {#each result.parts as part}{#if part.mark}<mark
                        class="bg-transparent font-bold text-ink underline decoration-accent decoration-2 underline-offset-[3px]"
                        >{part.text}</mark
                      >{:else}{part.text}{/if}{/each}
                </span>
                {#if result.item.hint}
                  <span class="hidden shrink-0 truncate text-xs text-ink-faint sm:inline" dir="auto"
                    >{result.item.hint}</span
                  >
                {/if}
                {#if result.item.shortcut}
                  <span class="hidden shrink-0 items-center gap-1 sm:inline-flex" aria-hidden="true">
                    {#each shortcutKeys(result.item.shortcut, keyLabels) as key}
                      <kbd
                        class="inline-flex min-h-5 min-w-5 items-center justify-center rounded-ui border border-line bg-surface px-1 text-whisper text-ink-faint"
                        >{key}</kbd
                      >
                    {/each}
                  </span>
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>

      <!-- The list changes under a field that keeps focus, so its size is said aloud. -->
      <p class="sr-only" role="status" aria-live="polite">{flat.length ? countLabel(flat.length) : emptyLabel}</p>
      {#if $$slots.footer}
        <div class="border-t border-line px-4 py-2 text-whisper text-ink-faint">
          <slot name="footer" />
        </div>
      {/if}
    </div>
  </div>
{/if}

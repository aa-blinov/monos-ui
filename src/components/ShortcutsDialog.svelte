<script>
  /**
   * The "Keyboard shortcuts" help: every shortcut the app has, in groups, with
   * the platform's own key caps and a search over the labels.
   *
   * `shortcuts` is an array of `{ keys, label, group }` or the registry from
   * `createShortcuts`, so a host that declares its keys once never writes the
   * help twice. `keys` is one shortcut (`mod+shift+z`) or an array of alternatives.
   *
   * `hotkey` opens the dialog from anywhere on the page, `?` by default, as in
   * most web apps; pass '' when the registry already carries the key. `open` is
   * bindable.
   */
  import { createEventDispatcher } from 'svelte';
  import { fuzzyMatch, markRanges, shortcutKeys } from '../floating.js';
  import { isTextField, shortcutMatcher } from '../shortcuts.js';
  import Kbd from './Kbd.svelte';
  import Modal from './Modal.svelte';
  import SearchField from './SearchField.svelte';

  export let open = false;
  export let shortcuts = [];
  export let title = 'Keyboard shortcuts';
  export let searchLabel = 'Search shortcuts';
  export let emptyLabel = 'No shortcut matches';
  export let otherLabel = 'General';
  export let orLabel = 'or';
  export let closeLabel = 'Close';
  export let hotkey = '?';
  export let keyLabels = {};

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let query = '';
  let searchEl = null;

  // A registry hands over its store; a store or an array passes through as it is.
  $: source = shortcuts && !Array.isArray(shortcuts) ? shortcuts.list || shortcuts : null;
  $: entries = (source ? $source : shortcuts) || [];
  $: matchesHotkey = shortcutMatcher(hotkey);

  $: groups = (() => {
    const map = new Map();
    for (const entry of entries) {
      const keys = (Array.isArray(entry.keys) ? entry.keys : [entry.keys]).filter(Boolean);
      if (!keys.length) continue;
      const match = fuzzyMatch(query, entry.label);
      if (!match) continue;
      const group = entry.group || otherLabel;
      if (!map.has(group)) map.set(group, []);
      map.get(group).push({
        id: entry.id ?? `${group}:${entry.label}:${keys.join('|')}`,
        keys,
        parts: markRanges(String(entry.label), match.ranges),
      });
    }
    return [...map.entries()];
  })();

  $: if (!open) query = '';

  function onWindowKeydown(event) {
    if (!hotkey || event.defaultPrevented || isTextField(event.target) || !matchesHotkey(event)) return;
    event.preventDefault();
    open = !open;
    if (!open) dispatch('close');
  }

  // The search field clears itself on the first Escape; only the second one closes the dialog.
  function onSearchKeydown(event) {
    if (event.key === 'Escape' && event.defaultPrevented) event.stopPropagation();
  }
</script>

<svelte:window on:keydown={onWindowKeydown} />

<Modal bind:open {title} {closeLabel} size="lg" initialFocus={searchEl} class={className} on:close>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div on:keydown={onSearchKeydown}>
    <SearchField bind:value={query} bind:inputEl={searchEl} label={searchLabel} placeholder={searchLabel} />
  </div>

  <div class="mt-4 space-y-5">
    {#each groups as [group, rows] (group)}
      <section aria-label={group}>
        <h3 class="pb-1 text-whisper uppercase tracking-widest text-ink-faint">{group}</h3>
        <ul class="divide-y divide-line">
          {#each rows as row (row.id)}
            <li class="flex min-h-9 items-center gap-4 py-1.5 text-sm text-ink-soft max-sm:min-h-11 touch:min-h-11">
              <span class="min-w-0 flex-1">
                {#each row.parts as part}{#if part.mark}<mark
                      class="bg-transparent font-bold text-ink underline decoration-accent decoration-2 underline-offset-[3px]"
                      >{part.text}</mark
                    >{:else}{part.text}{/if}{/each}
              </span>
              <span class="flex shrink-0 flex-wrap items-center justify-end gap-1">
                {#each row.keys as shortcut, at}
                  {#if at > 0}<span class="px-0.5 text-whisper text-ink-faint">{orLabel}</span>{/if}
                  <!-- A shortcut is pressed left to right in every language. -->
                  <span dir="ltr" class="inline-flex items-center gap-1">
                    {#each shortcutKeys(shortcut, keyLabels) as cap}
                      <Kbd class="min-w-6 justify-center">{cap}</Kbd>
                    {/each}
                  </span>
                {/each}
              </span>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
    {#if !groups.length}
      <p class="py-8 text-center text-xs text-ink-faint" role="status">{emptyLabel}</p>
    {/if}
  </div>
</Modal>

<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A bell with an unread count that opens the list of notifications. `items`
   * is `{ id, title, body?, time, read?, href? }[]` and is bindable: marking one
   * or all as read updates it and dispatches `read` (`{ id }`) or `readall`, so
   * a host that keeps its own list can write the change back. Choosing an item
   * dispatches `select` (`{ item }`) and marks it read; an item with `href` is a
   * link.
   *
   * The count is part of the bell's name ("Notifications, 3 unread"); the badge
   * is only its picture. When the unread count grows while the page is open,
   * `announce(count)` is said politely, once. Unread items come first under
   * `newLabel`, the rest under `earlierLabel`, each with its relative time.
   *
   * The panel is a Popover: Escape closes it and returns to the bell, and the
   * Up and Down arrows, Home and End move between the items.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import IconButton from './IconButton.svelte';
  import Popover from './Popover.svelte';
  import RelativeTime from './RelativeTime.svelte';

  export let items = [];
  export let open = false;
  export let label = 'Notifications';
  export let unreadLabel = (count) => `${count} unread`;
  export let announce = (count) => `${count} unread ${count === 1 ? 'notification' : 'notifications'}`;
  export let newLabel = 'New';
  export let earlierLabel = 'Earlier';
  export let markReadLabel = 'Mark as read';
  export let markAllLabel = 'Mark all as read';
  export let unreadWord = 'Unread';
  export let emptyLabel = 'You are all caught up.';
  export let locale = undefined;
  export let max = 99;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const titleId = `ui-notifications-title-${uid}`;
  let list;
  let spoken = '';
  let lastUnread = null;

  $: unread = items.filter((item) => !item.read);
  $: earlier = items.filter((item) => item.read);
  $: count = unread.length;
  $: badge = count > max ? `${max}+` : String(count);
  $: bellName = count ? `${label}, ${unreadLabel(count)}` : label;

  // Only growth is news; the first count, and reading, stay quiet.
  $: noteCount(count);
  function noteCount(next) {
    if (lastUnread !== null && next > lastUnread) spoken = announce(next);
    lastUnread = next;
  }

  function markRead(item) {
    if (item.read) return;
    items = items.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry));
    dispatch('read', { id: item.id });
  }

  async function markAll() {
    if (!count) return;
    items = items.map((entry) => (entry.read ? entry : { ...entry, read: true }));
    dispatch('readall');
    // The button that had focus is gone; the panel keeps it.
    await tick();
    list?.closest('[role="dialog"]')?.focus();
  }

  // The button goes away once the item is read, and the item moves under
  // `earlierLabel`; focus follows the item rather than falling to the page.
  async function markReadFromButton(item) {
    markRead(item);
    await tick();
    [...(list?.querySelectorAll('[data-notification]') || [])]
      .find((row) => row.dataset.notification === String(item.id))
      ?.focus();
  }

  function choose(item) {
    markRead(item);
    dispatch('select', { item });
  }

  function onListKeydown(event) {
    const rows = [...(list?.querySelectorAll('[data-notification]') || [])];
    if (!rows.length) return;
    const at = rows.indexOf(document.activeElement);
    let next = null;
    if (event.key === 'ArrowDown') next = at < 0 ? 0 : Math.min(rows.length - 1, at + 1);
    else if (event.key === 'ArrowUp') next = at < 0 ? rows.length - 1 : Math.max(0, at - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = rows.length - 1;
    if (next === null) return;
    event.preventDefault();
    rows[next].focus();
  }
</script>

<div class="relative inline-flex {className}">
  <Popover bind:open {label} width="lg" align="end" focusOnOpen on:open>
    <svelte:fragment slot="trigger" let:toggle let:triggerProps>
      <span class="relative inline-flex">
        <IconButton label={bellName} tooltipText={label} variant="ghost" on:click={toggle} {...triggerProps}>
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
            <path d="M10 20.5a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
        </IconButton>
        {#if count}
          <span
            class="pointer-events-none absolute -end-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-whisper font-bold tabular-nums leading-none text-canvas"
            aria-hidden="true"><bdi>{badge}</bdi></span
          >
        {/if}
      </span>
    </svelte:fragment>

    <div class="-m-4">
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 id={titleId} class="text-sm font-bold">{label}</h2>
        {#if count}
          <button
            type="button"
            class="rounded-ui px-1 text-xs text-ink-soft outline-none transition-colors duration-fast hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
            on:click={markAll}>{markAllLabel}</button
          >
        {/if}
      </div>
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div
        bind:this={list}
        class="max-h-[min(24rem,calc(100dvh-10rem))] overflow-y-auto py-1"
        on:keydown={onListKeydown}
      >
        {#if !items.length}
          <p class="px-4 py-8 text-center text-sm text-ink-soft">{emptyLabel}</p>
        {:else}
          {#each [{ heading: newLabel, entries: unread }, { heading: earlierLabel, entries: earlier }] as group (group.heading)}
            {#if group.entries.length}
              <h3 class="px-4 pb-1 pt-3 text-whisper uppercase tracking-widest text-ink-faint">{group.heading}</h3>
              <ul aria-label={group.heading}>
                {#each group.entries as item (item.id)}
                  <li class="group relative flex items-start gap-1 pe-2">
                    <svelte:element
                      this={item.href ? 'a' : 'button'}
                      href={item.href || undefined}
                      type={item.href ? undefined : 'button'}
                      data-notification={item.id}
                      class="flex min-w-0 flex-1 items-start gap-3 rounded-ui py-2.5 ps-4 text-start outline-none transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
                      on:click={() => choose(item)}
                    >
                      <span
                        class="mt-1.5 h-2 w-2 shrink-0 rounded-full {item.read ? 'bg-transparent' : 'bg-accent'}"
                        aria-hidden="true"
                      ></span>
                      <span class="min-w-0 flex-1">
                        {#if !item.read}<span class="sr-only">{`${unreadWord}: `}</span>{/if}
                        <span class="block text-sm {item.read ? 'text-ink-soft' : 'font-bold text-ink'}"
                          >{item.title}</span
                        >
                        {#if item.body}
                          <span class="mt-0.5 block text-xs text-ink-soft">{item.body}</span>
                        {/if}
                        {#if item.time !== undefined && item.time !== null}
                          <span class="mt-1 block text-xs text-ink-faint"
                            ><RelativeTime date={item.time} {locale} /></span
                          >
                        {/if}
                      </span>
                    </svelte:element>
                    {#if !item.read}
                      <IconButton
                        label={markReadLabel}
                        variant="ghost"
                        size="sm"
                        class="mt-2 shrink-0"
                        on:click={() => markReadFromButton(item)}
                      >
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="m5 12.5 4.5 4.5L19 7.5"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </IconButton>
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          {/each}
        {/if}
      </div>
    </div>
  </Popover>
  <p class="sr-only" aria-live="polite" aria-atomic="true">{spoken}</p>
</div>

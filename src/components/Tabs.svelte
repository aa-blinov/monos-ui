<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A tab list. `items` are data; the panel content comes through the `panel`
   * slot, which receives the active id. The list follows the WAI-ARIA tabs
   * pattern: one tab is in the tab order, arrows and Home/End move and select.
   * With `closable`, Delete on a tab dispatches `close`; the small cross is for
   * the pointer and stays out of the tab order and the accessibility tree,
   * because a tab list may own nothing but tabs.
   *
   *   <Tabs items={tabs} bind:value>
   *     <svelte:fragment slot="panel" let:active>…</svelte:fragment>
   *   </Tabs>
   */
  import { createIndicator } from '../motion.js';
  import { createEventDispatcher, tick } from 'svelte';
  import { logicalKey } from '../floating.js';

  export let items = [];
  export let value = '';
  export let label = '';
  export let variant = 'line';
  export let closable = false;
  export let closeLabel = 'Close';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const baseId = `ui-tabs-${++counter}`;
  const panelId = `${baseId}-panel`;
  let listEl;
  const { send, receive } = createIndicator();

  $: if (items.length && !items.some((item) => item.id === value && !item.disabled)) {
    const first = items.find((item) => !item.disabled);
    if (first) value = first.id;
  }

  $: activeTabId = `${baseId}-tab-${value}`;

  function select(item) {
    if (item.disabled || item.id === value) return;
    value = item.id;
    dispatch('change', value);
  }

  // Reactive, so the classes follow `value`: a plain function would be read once per item.
  $: tabClass = (item) => {
    const base =
      'inline-flex items-center whitespace-nowrap text-xs uppercase tracking-widest max-sm:min-h-11 touch:min-h-11 transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30';
    if (variant === 'pill') {
      return `relative min-h-7 rounded-ui px-3 ${base} ${value === item.id ? 'font-bold text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]' : 'text-ink-soft hover:text-ink'} ${item.class || ''}`;
    }
    if (variant === 'bare') {
      return `min-h-7 rounded-ui px-2 ${base} ${value === item.id ? 'bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] font-bold text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]' : 'text-ink-soft hover:bg-surface hover:text-ink'} ${item.class || ''}`;
    }
    return `relative px-0.5 pb-2 pt-1 ${base} ${value === item.id ? 'font-bold text-accent-text' : 'text-ink-faint hover:text-ink'} ${item.class || ''}`;
  };

  async function onKeydown(event, index) {
    const enabled = items.map((item, at) => ({ item, at })).filter(({ item }) => !item.disabled);
    const position = enabled.findIndex(({ at }) => at === index);
    let next = position;
    if (logicalKey(event) === 'ArrowRight') next = position + 1;
    else if (logicalKey(event) === 'ArrowLeft') next = position - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    else if (event.key === 'Delete' && closable) {
      event.preventDefault();
      dispatch('close', items[index].id);
      return;
    } else return;
    event.preventDefault();
    if (!enabled.length) return;
    const wrapped = (next + enabled.length) % enabled.length;
    select(enabled[wrapped].item);
    await tick();
    listEl?.querySelector('[role="tab"][tabindex="0"]')?.focus();
  }
</script>

<div class={className}>
  <div
    bind:this={listEl}
    role="tablist"
    aria-label={label || undefined}
    class={variant === 'pill'
      ? 'inline-flex max-w-full overflow-x-auto overflow-y-hidden rounded-ui border border-line bg-surface p-0.5'
      : variant === 'bare'
        ? 'flex max-w-full gap-1 overflow-x-auto overflow-y-hidden'
        : 'flex max-w-full gap-6 overflow-x-auto overflow-y-hidden border-b border-line'}
  >
    {#each items as item, index}
      <div class="group flex items-center">
        <button
          type="button"
          role="tab"
          id="{baseId}-tab-{item.id}"
          data-testid={item.testid || undefined}
          aria-selected={value === item.id}
          aria-controls={$$slots.panel ? panelId : undefined}
          tabindex={value === item.id ? 0 : -1}
          aria-keyshortcuts={closable ? 'Delete' : undefined}
          disabled={item.disabled}
          class={tabClass(item)}
          on:click={() => select(item)}
          on:keydown={(event) => onKeydown(event, index)}
        >
          {#if variant === 'pill' && value === item.id}
            <span
              class="absolute inset-0 rounded-ui bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ui-accent)_45%,transparent)]"
              in:receive={{ key: 'marker' }}
              out:send={{ key: 'marker' }}
              aria-hidden="true"
            ></span>
          {/if}
          <span class="relative">{item.label}</span>
          {#if variant === 'line' && value === item.id}
            <span
              class="absolute inset-x-0 bottom-0 h-0.5 bg-accent-text forced-colors:bg-[Highlight]"
              in:receive={{ key: 'marker' }}
              out:send={{ key: 'marker' }}
              aria-hidden="true"
            ></span>
          {/if}
        </button>
        {#if closable}
          <button
            type="button"
            tabindex="-1"
            aria-hidden="true"
            title={closeLabel}
            data-testid={item.closeTestid || undefined}
            class="me-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-ui text-ink-soft opacity-0 transition-opacity duration-fast hover:text-ink group-hover:opacity-100 touch:opacity-60 {value ===
            item.id
              ? 'opacity-60'
              : ''}"
            on:click|stopPropagation={() => dispatch('close', item.id)}
          >
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            </svg>
          </button>
        {/if}
      </div>
    {/each}
  </div>

  {#if $$slots.panel}
    <div
      role="tabpanel"
      id={panelId}
      aria-labelledby={activeTabId}
      tabindex="0"
      class="mt-4 rounded-ui outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)]"
    >
      <slot name="panel" active={value} />
    </div>
  {/if}
</div>

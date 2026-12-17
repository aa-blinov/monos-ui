<script>
  /**
   * A two-pane transfer list for moving items between available and chosen
   * pools. Stacks vertically on narrow screens and sits side-by-side on
   * desktop; supports optional search filtering and keyboard selection.
   */
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';

  export let items = [];
  export let value = [];
  export let availableTitle = 'Available';
  export let chosenTitle = 'Selected';
  export let searchPlaceholder = 'Filter';
  export let emptyLabel = 'No items';
  export let searchable = true;
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  let leftQuery = '';
  let rightQuery = '';
  let leftChecked = [];
  let rightChecked = [];

  $: chosenSet = new Set(value);
  $: availableItems = items.filter((item) => !chosenSet.has(item.value));
  $: chosenItems = items.filter((item) => chosenSet.has(item.value));

  $: filteredAvailable = leftQuery.trim()
    ? availableItems.filter((item) =>
        String(item.label ?? item.value)
          .toLowerCase()
          .includes(leftQuery.trim().toLowerCase()),
      )
    : availableItems;

  $: filteredChosen = rightQuery.trim()
    ? chosenItems.filter((item) =>
        String(item.label ?? item.value)
          .toLowerCase()
          .includes(rightQuery.trim().toLowerCase()),
      )
    : chosenItems;

  function toggle(list, id) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function moveRight() {
    if (!leftChecked.length || disabled) return;
    const next = [...value, ...leftChecked.filter((id) => !chosenSet.has(id))];
    value = next;
    leftChecked = [];
    dispatch('change', next);
  }

  function moveLeft() {
    if (!rightChecked.length || disabled) return;
    const remove = new Set(rightChecked);
    const next = value.filter((id) => !remove.has(id));
    value = next;
    rightChecked = [];
    dispatch('change', next);
  }

  function moveAllRight() {
    if (!availableItems.length || disabled) return;
    const next = items.filter((item) => !item.disabled || chosenSet.has(item.value)).map((item) => item.value);
    value = next;
    leftChecked = [];
    dispatch('change', next);
  }

  function moveAllLeft() {
    if (!chosenItems.length || disabled) return;
    const next = chosenItems.filter((item) => item.disabled).map((item) => item.value);
    value = next;
    rightChecked = [];
    dispatch('change', next);
  }
</script>

<div class="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center {className}">
  <!-- Available pane -->
  <div class="flex min-w-0 flex-col rounded-ui border border-line bg-canvas">
    <div class="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
      <span class="text-whisper font-bold uppercase tracking-widest text-ink-soft">{availableTitle}</span>
      <span class="text-whisper tabular-nums text-ink-faint">{availableItems.length}</span>
    </div>
    {#if searchable}
      <div class="border-b border-line px-2.5 py-1.5">
        <input
          type="search"
          bind:value={leftQuery}
          placeholder={searchPlaceholder}
          aria-label="{availableTitle} {searchPlaceholder}"
          {disabled}
          class="h-7 w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-faint"
        />
      </div>
    {/if}
    <ul class="m-0 h-48 list-none space-y-0.5 overflow-y-auto p-1.5">
      {#each filteredAvailable as item (item.value)}
        <li>
          <label
            class="flex min-h-8 cursor-pointer items-center gap-2 rounded-[calc(var(--ui-radius)-2px)] px-2 text-sm text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink max-sm:min-h-11 touch:min-h-11 {item.disabled ||
            disabled
              ? 'cursor-not-allowed opacity-40'
              : ''}"
          >
            <Checkbox
              checked={leftChecked.includes(item.value)}
              disabled={disabled || item.disabled}
              on:change={() => (leftChecked = toggle(leftChecked, item.value))}
            />
            <span class="min-w-0 truncate">{item.label ?? item.value}</span>
          </label>
        </li>
      {:else}
        <li class="px-2 py-6 text-center text-xs text-ink-faint">{emptyLabel}</li>
      {/each}
    </ul>
  </div>

  <!-- Controls -->
  <div class="flex flex-wrap items-center justify-center gap-1.5 md:flex-col">
    <Button
      variant="secondary"
      size="sm"
      disabled={disabled || !leftChecked.length}
      aria-label="Move selected to {chosenTitle}"
      on:click={moveRight}>&gt;</Button
    >
    <Button
      variant="secondary"
      size="sm"
      disabled={disabled || !rightChecked.length}
      aria-label="Move selected to {availableTitle}"
      on:click={moveLeft}>&lt;</Button
    >
    <Button
      variant="quiet"
      size="sm"
      disabled={disabled || !availableItems.length}
      aria-label="Move all to {chosenTitle}"
      on:click={moveAllRight}>&gt;&gt;</Button
    >
    <Button
      variant="quiet"
      size="sm"
      disabled={disabled || !chosenItems.length}
      aria-label="Move all to {availableTitle}"
      on:click={moveAllLeft}>&lt;&lt;</Button
    >
  </div>

  <!-- Chosen pane -->
  <div class="flex min-w-0 flex-col rounded-ui border border-line bg-canvas">
    <div class="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
      <span class="text-whisper font-bold uppercase tracking-widest text-ink-soft">{chosenTitle}</span>
      <span class="text-whisper tabular-nums text-ink-faint">{chosenItems.length}</span>
    </div>
    {#if searchable}
      <div class="border-b border-line px-2.5 py-1.5">
        <input
          type="search"
          bind:value={rightQuery}
          placeholder={searchPlaceholder}
          aria-label="{chosenTitle} {searchPlaceholder}"
          {disabled}
          class="h-7 w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-faint"
        />
      </div>
    {/if}
    <ul class="m-0 h-48 list-none space-y-0.5 overflow-y-auto p-1.5">
      {#each filteredChosen as item (item.value)}
        <li>
          <label
            class="flex min-h-8 cursor-pointer items-center gap-2 rounded-[calc(var(--ui-radius)-2px)] px-2 text-sm text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink max-sm:min-h-11 touch:min-h-11 {item.disabled ||
            disabled
              ? 'cursor-not-allowed opacity-40'
              : ''}"
          >
            <Checkbox
              checked={rightChecked.includes(item.value)}
              disabled={disabled || item.disabled}
              on:change={() => (rightChecked = toggle(rightChecked, item.value))}
            />
            <span class="min-w-0 truncate">{item.label ?? item.value}</span>
          </label>
        </li>
      {:else}
        <li class="px-2 py-6 text-center text-xs text-ink-faint">{emptyLabel}</li>
      {/each}
    </ul>
  </div>
</div>

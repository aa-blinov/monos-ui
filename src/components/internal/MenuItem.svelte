<script>
  /**
   * One row of MenuPanel. Internal: MenuPanel draws it inside a group when the
   * row sits under a heading, and outside one otherwise.
   */
  import { createEventDispatcher } from 'svelte';
  import { shortcutKeys } from '../../floating.js';

  export let item;
  export let index;
  export let expanded = false;
  export let controls = undefined;
  export let keyLabels = {};

  const dispatch = createEventDispatcher();
</script>

<button
  type="button"
  data-index={index}
  data-sub={item.items ? (item.value ?? item.label) : undefined}
  role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
  aria-checked={item.checked === undefined ? undefined : item.checked ? 'true' : 'false'}
  aria-haspopup={item.items ? 'menu' : undefined}
  aria-expanded={item.items ? (expanded ? 'true' : 'false') : undefined}
  aria-controls={item.items && expanded ? controls : undefined}
  aria-disabled={item.disabled ? 'true' : undefined}
  tabindex="-1"
  class="flex min-h-8 w-full items-center gap-2.5 rounded-ui px-3 text-start text-sm outline-none transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 {item.danger
    ? 'text-danger-text hover:bg-[color-mix(in_srgb,var(--ui-danger)_10%,transparent)] focus:bg-[color-mix(in_srgb,var(--ui-danger)_10%,transparent)] forced-colors:focus:outline forced-colors:focus:outline-2 forced-colors:focus:-outline-offset-2 forced-colors:focus:outline-[Highlight]'
    : 'text-ink-soft hover:bg-surface hover:text-ink focus:bg-surface focus:text-ink forced-colors:focus:outline forced-colors:focus:outline-2 forced-colors:focus:-outline-offset-2 forced-colors:focus:outline-[Highlight]'} {expanded
    ? 'bg-surface text-ink'
    : ''} {item.disabled ? 'cursor-not-allowed opacity-30' : ''}"
  on:click={(event) => dispatch('choose', { item, element: event.currentTarget })}
  on:pointerenter={(event) => {
    if (event.pointerType !== 'mouse') return;
    event.currentTarget.focus();
    dispatch('hover', { item, element: event.currentTarget });
  }}
>
  <span class="inline-flex w-4 shrink-0 justify-center" aria-hidden="true">
    {#if item.checked}
      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
        <path
          d="m20 6-11 11-5-5"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    {:else if item.icon}
      <svelte:component this={item.icon} size={15} strokeWidth="1.7" />
    {/if}
  </span>
  <span class="min-w-0 flex-1 truncate" dir="auto">{item.label}</span>
  {#if item.shortcut}
    <!-- A shortcut is pressed left to right in every language. -->
    <span dir="ltr" class="shrink-0 text-whisper tracking-wider text-ink-faint max-sm:hidden" aria-hidden="true"
      >{shortcutKeys(item.shortcut, keyLabels).join(' ')}</span
    >
  {/if}
  {#if item.items}
    <svg class="h-3.5 w-3.5 shrink-0 text-ink-soft rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m9 6 6 6-6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  {/if}
</button>

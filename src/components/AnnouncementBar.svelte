<script context="module">
  // Dismissed ids, read once per page from the host's storage key.
  // Every touch of storage is inside the try, the global read included: with
  // cookies blocked or in a sandboxed frame, reading `localStorage` itself throws.
  function readDismissed(key) {
    if (!key) return [];
    try {
      if (typeof localStorage === 'undefined') return [];
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeDismissed(key, ids) {
    if (!key) return;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // A private window or blocked storage: the bar is gone for this visit only.
    }
  }
</script>

<script>
  /**
   * A slim bar above a site's header: a short `message`, an optional link
   * (`href` with `linkLabel`) and, with `dismissible`, a close button named by
   * `dismissLabel`. It is a region named by `label`.
   *
   * tone: neutral | inverse | accent | success | warning | danger
   *
   * A status tone adds a dot and a word (`toneLabels`), so the tone is not colour
   * alone; the text stays on the page colours, which keep their contrast in every
   * theme. With `id` and `storageKey`, a dismissal is remembered in localStorage
   * under that key, and the bar stays away on the next visit; a new `id` (a new
   * announcement) shows again. `visible` is bindable; `dismiss` is dispatched.
   * Leaving takes only the bar's own height: nothing below jumps further. It
   * renders once mounted in the browser, so a server-rendered page never flashes
   * a bar the stored dismissal would hide.
   */
  import { createEventDispatcher, onMount } from 'svelte';
  import { collapse } from '../motion.js';

  export let message = '';
  export let href = '';
  export let linkLabel = '';
  export let tone = 'neutral';
  export let dismissible = false;
  export let dismissLabel = 'Dismiss announcement';
  export let label = 'Announcement';
  export let id = '';
  export let storageKey = '';
  export let toneLabels = { accent: 'New', success: 'Done', warning: 'Warning', danger: 'Important' };
  export let visible = true;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let checked = '';
  let mounted = false;
  onMount(() => (mounted = true));

  // Read storage when the key or the id changes, so a remembered bar never shows.
  $: if (`${storageKey}|${id}` !== checked) {
    checked = `${storageKey}|${id}`;
    if (id && readDismissed(storageKey).includes(id)) visible = false;
  }

  const dots = {
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };

  function dismiss() {
    visible = false;
    if (id && storageKey) {
      const ids = readDismissed(storageKey);
      if (!ids.includes(id)) writeDismissed(storageKey, [...ids, id]);
    }
    dispatch('dismiss', { id });
  }
</script>

{#if mounted && visible}
  <div
    role="region"
    aria-label={label}
    class="overflow-hidden {tone === 'inverse'
      ? 'bg-ink text-canvas'
      : 'border-b border-line bg-surface text-ink'} {className}"
    out:collapse
  >
    <div class="mx-auto flex min-h-10 max-w-7xl items-center gap-3 px-4 py-2 text-sm">
      <p class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
        {#if dots[tone]}
          <span class="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest">
            <span class="h-2 w-2 rounded-full {dots[tone]}" aria-hidden="true"></span>{toneLabels[tone] || ''}<span
              class="sr-only">{': '}</span
            >
          </span>
        {/if}
        <span>{message}<slot /></span>
        {#if href && linkLabel}
          <a
            {href}
            class="font-bold underline underline-offset-2 transition-opacity duration-fast hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
            >{linkLabel}</a
          >
        {/if}
      </p>
      {#if dismissible}
        <button
          type="button"
          aria-label={dismissLabel}
          class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-ui transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-current max-sm:h-11 max-sm:w-11 {tone ===
          'inverse'
            ? 'hover:opacity-80'
            : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}"
          on:click={dismiss}
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
        </button>
      {/if}
    </div>
  </div>
{/if}

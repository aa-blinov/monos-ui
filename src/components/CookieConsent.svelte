<script context="module">
  let counter = 0;

  // Every touch of storage is inside the try, the global read included: with
  // cookies blocked or in a sandboxed frame, reading `localStorage` itself throws.
  function readStored(key) {
    if (!key) return null;
    try {
      if (typeof localStorage === 'undefined') return null;
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      const choices = value?.choices;
      return choices && typeof choices === 'object' && !Array.isArray(choices) ? value : null;
    } catch {
      return null;
    }
  }

  function writeStored(key, value) {
    if (!key) return;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Blocked storage: the choice holds for this visit only.
    }
  }
</script>

<script>
  /**
   * A cookie consent banner: a region at the foot of the window, never a modal
   * that traps the page, and it does not take focus when the page loads. It is
   * announced politely once. Accept all and Reject all are one click each and
   * look the same, so refusing is as easy as agreeing; `chooseLabel` opens a
   * dialog with a switch per category.
   *
   * `categories` is `{ id, label, description?, required? }[]`; a required one
   * (necessary cookies) is on and locked. `choices` is bindable (`{ [id]: boolean }`).
   * Every decision dispatches `change` with `{ choices, method }` (method is
   * accept, reject or save). With `storageKey` the decision is kept in
   * localStorage and the banner stays away on later visits; `openSettings()`
   * reopens the dialog, for a "Cookie settings" link in the footer. `open` is
   * bindable and says whether the banner shows.
   *
   * `fixed` pins it to the bottom of the window with safe-area insets; turn it
   * off to place the banner yourself.
   *
   * When a decision removes the control that had focus (a banner button, or
   * the Choose button a closing dialog returns to), focus goes to `returnFocus`
   * (an element or a selector), else to what had it before the banner, else to
   * the page's `main`, else to the page's first focusable control. The banner renders only once mounted in the browser, so
   * server-rendered pages never flash a banner the stored choice would hide.
   */
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { TABBABLE } from '../floating.js';
  import { rise } from '../motion.js';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import Switch from './Switch.svelte';

  export let categories = [
    { id: 'necessary', label: 'Necessary', description: 'Sign-in, security and your choices here.', required: true },
    { id: 'analytics', label: 'Analytics', description: 'Counting visits to learn what to improve.' },
    { id: 'marketing', label: 'Marketing', description: 'Ads and offers that follow you to other sites.' },
  ];
  export let choices = {};
  export let open = undefined;
  export let storageKey = '';
  export let fixed = true;
  export let title = 'Cookies';
  export let message = 'We use cookies to run this site and, with your consent, to measure and improve it.';
  export let acceptLabel = 'Accept all';
  export let rejectLabel = 'Reject all';
  export let chooseLabel = 'Choose';
  export let saveLabel = 'Save choices';
  export let settingsTitle = 'Cookie settings';
  export let settingsDescription = 'Choose which cookies this site may use. You can change this at any time.';
  export let requiredLabel = 'Always on';
  export let returnFocus = null;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const titleId = `ui-cookie-title-${uid}`;
  const messageId = `ui-cookie-message-${uid}`;

  let settingsOpen = false;
  let draft = {};
  let announcement = '';
  let mounted = false;
  let banner;
  let before = null;
  let refocus = false;
  let leaving = null;

  // Without a stored decision the banner shows; the host can force it either way.
  const stored = readStored(storageKey);
  if (stored) choices = { ...stored.choices };
  if (open === undefined) open = !stored;

  $: required = new Set(categories.filter((category) => category.required).map((category) => category.id));

  function decide(next, method) {
    const active = typeof document === 'undefined' ? null : document.activeElement;
    // The dialog hands focus back to the Choose button, which leaves with the banner.
    refocus = settingsOpen || Boolean(banner && active && banner.contains(active));
    leaving = banner;
    choices = next;
    open = false;
    announcement = '';
    settingsOpen = false;
    writeStored(storageKey, { choices: next, at: new Date().toISOString() });
    dispatch('change', { choices: next, method });
  }

  function all(value) {
    return Object.fromEntries(categories.map((category) => [category.id, category.required ? true : value]));
  }

  export function openSettings() {
    draft = Object.fromEntries(
      categories.map((category) => [category.id, category.required ? true : Boolean(choices[category.id])]),
    );
    settingsOpen = true;
  }

  // Remember where focus came from, to give it back when the banner goes.
  // The settings dialog handing focus back is not where the person came from.
  function onFocusIn(event) {
    const from = event.relatedTarget;
    if (!from || banner?.contains(from) || from.closest?.('[aria-modal="true"]')) return;
    before = from;
  }

  function target() {
    if (returnFocus) {
      let element = null;
      try {
        element = typeof returnFocus === 'string' ? document.querySelector(returnFocus) : returnFocus;
      } catch {
        // An invalid selector falls through to the next choice rather than throwing.
      }
      if (element?.isConnected) return element;
    }
    if (before?.isConnected && !banner?.contains(before)) return before;
    const main = document.querySelector('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      return main;
    }
    // Last, the page's first focusable control, so the next Tab continues from the
    // top rather than from nowhere.
    return [...document.querySelectorAll(TABBABLE)].find((element) => !leaving?.contains(element)) || null;
  }

  // After the banner has left (and the dialog has returned focus into it), focus
  // that would otherwise fall to the body goes somewhere a person can continue.
  async function onGone() {
    if (!refocus || typeof document === 'undefined') return;
    refocus = false;
    await tick();
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected || Boolean(leaving?.contains(active));
    if (lost) target()?.focus({ preventScroll: true });
    leaving = null;
  }

  function save() {
    decide({ ...draft, ...Object.fromEntries([...required].map((id) => [id, true])) }, 'save');
  }

  // Announce after mount: a live region filled on its first render is often not read.
  onMount(() => {
    mounted = true;
    if (!open) return;
    const timer = setTimeout(() => (announcement = `${title}. ${message}`), 300);
    return () => clearTimeout(timer);
  });
</script>

{#if mounted && open}
  <div
    bind:this={banner}
    role="region"
    aria-labelledby={titleId}
    aria-describedby={messageId}
    class="{fixed
      ? 'fixed inset-x-0 bottom-0 z-modal px-3 pb-[calc(0.75rem+var(--ui-safe-bottom))] sm:px-4'
      : ''} {className}"
    in:rise
    out:rise
    on:focusin={onFocusIn}
    on:outroend={onGone}
  >
    <div
      class="mx-auto flex max-w-3xl flex-col gap-4 rounded-ui border border-line bg-canvas p-4 text-ink shadow-overlay sm:flex-row sm:items-end sm:p-5"
    >
      <div class="min-w-0 flex-1">
        <p id={titleId} class="text-sm font-bold">{title}</p>
        <p id={messageId} class="mt-1 text-xs leading-relaxed text-ink-soft">{message}<slot /></p>
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" on:click={() => decide(all(false), 'reject')}>{rejectLabel}</Button>
        <Button variant="secondary" size="sm" on:click={() => decide(all(true), 'accept')}>{acceptLabel}</Button>
        <Button variant="text" size="sm" on:click={openSettings}>{chooseLabel}</Button>
      </div>
    </div>
  </div>
{/if}
<p class="sr-only" aria-live="polite">{announcement}</p>

<Modal bind:open={settingsOpen} title={settingsTitle} description={settingsDescription} size="md">
  <ul class="divide-y divide-line">
    {#each categories as category (category.id)}
      <li class="flex items-start justify-between gap-4 py-3">
        <div class="min-w-0">
          <p class="text-sm font-bold text-ink">{category.label}</p>
          {#if category.description}
            <p class="mt-0.5 text-xs leading-relaxed text-ink-soft">{category.description}</p>
          {/if}
        </div>
        <div class="flex shrink-0 items-center gap-2">
          {#if category.required}
            <span class="text-xs text-ink-faint">{requiredLabel}</span>
          {/if}
          <Switch
            checked={category.required ? true : Boolean(draft[category.id])}
            disabled={category.required}
            aria-label={category.label}
            on:change={(event) => (draft = { ...draft, [category.id]: event.detail })}
          />
        </div>
      </li>
    {/each}
  </ul>
  <svelte:fragment slot="footer">
    <Button variant="secondary" on:click={() => decide(all(false), 'reject')}>{rejectLabel}</Button>
    <Button variant="primary" on:click={save}>{saveLabel}</Button>
  </svelte:fragment>
</Modal>

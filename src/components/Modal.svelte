<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A modal panel. It names itself from `title`, holds Tab inside, closes on
   * Escape or a backdrop click, and returns focus to whatever opened it.
   *
   * `open` is bindable; `close` is dispatched. `footer` is a slot, so the
   * actions stay the product's words.
   */
  import { TABBABLE } from '../floating.js';
  import { fade, rise } from '../motion.js';
  import { closeOverlay, isTopModal, isTopOverlay, openOverlay } from '../overlay-stack.js';
  import { lockScroll, unlockScroll } from '../scroll-lock.js';
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import IconButton from './IconButton.svelte';

  export let open = false;
  export let title = '';
  export let description = '';
  export let size = 'md';
  export let widthClass = '';
  export let titleClass = 'text-lg font-bold tracking-tight';
  export let descriptionClass = 'mt-1.5 text-xs leading-relaxed text-ink-soft';
  export let closeLabel = 'Close';
  export let closeOnBackdrop = true;
  export let closeOnEscape = true;
  export let showClose = true;
  export let role = 'dialog';
  export let initialFocus = null;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const token = {};
  const titleId = `ui-modal-title-${uid}`;
  const descriptionId = `ui-modal-description-${uid}`;
  let panel;
  let lastFocused = null;
  let wasOpen = false;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
  };

  function focusables() {
    if (!panel) return [];
    return [...panel.querySelectorAll(TABBABLE)].filter(
      (element) => element.offsetParent !== null || element === document.activeElement,
    );
  }

  async function activate() {
    lastFocused = typeof document !== 'undefined' ? document.activeElement : null;
    lockScroll();
    await tick();
    // A control inside the dialog may already have taken focus (a title field that
    // autofocuses). Keep it; otherwise focus the requested control or the panel.
    if (initialFocus) initialFocus.focus();
    else if (!panel?.contains(document.activeElement)) panel?.focus();
  }

  function deactivate() {
    unlockScroll();
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    lastFocused = null;
  }

  $: if (open && !wasOpen) {
    wasOpen = true;
    openOverlay(token, { modal: true });
    void activate();
  }
  $: if (!open && wasOpen) {
    wasOpen = false;
    closeOverlay(token);
    deactivate();
  }

  // An AlertDialog passes its cancel button, which is bound after the dialog has mounted. Take the focus when
  // that reference arrives, without stealing it later from something the person chose.
  $: if (open && wasOpen && initialFocus && typeof document !== 'undefined' && document.activeElement === panel) {
    initialFocus.focus();
  }

  onDestroy(() => {
    if (!wasOpen) return;
    wasOpen = false;
    closeOverlay(token);
    deactivate();
  });

  function requestClose() {
    open = false;
    dispatch('close');
  }

  function onKeydown(event) {
    if (!open) return;
    if (event.key === 'Escape' && closeOnEscape) {
      if (!isTopOverlay(token)) return;
      // A list or menu inside already took this Escape for itself.
      if (event.defaultPrevented) return;
      event.preventDefault();
      requestClose();
      return;
    }
    if (event.key !== 'Tab' || !isTopModal(token)) return;
    const all = focusables();
    if (!all.length) {
      event.preventDefault();
      panel?.focus();
      return;
    }
    const first = all[0];
    const last = all[all.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  <div class="fixed inset-0 z-modal flex items-center justify-center p-4">
    <!-- The fade sits on a wrapper in the open block, so it runs as a local transition. -->
    <div class="absolute inset-0" in:fade out:fade>
      {#if closeOnBackdrop}
        <button
          type="button"
          tabindex="-1"
          aria-label={closeLabel}
          class="absolute inset-0 h-full w-full cursor-default bg-scrim backdrop-blur-sm"
          on:click={requestClose}
        ></button>
      {:else}
        <div class="absolute inset-0 h-full w-full bg-scrim backdrop-blur-sm" aria-hidden="true"></div>
      {/if}
    </div>
    <section
      bind:this={panel}
      in:rise
      out:rise
      {role}
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      tabindex="-1"
      class="relative z-10 max-h-[calc(100dvh-4rem)] overflow-y-auto rounded-ui border border-line bg-canvas p-6 text-ink sm:p-8 shadow-overlay outline-none {widthClass ||
        `w-full ${sizes[size] || sizes.md}`} {className}"
    >
      {#if showClose}
        <IconButton
          label={closeLabel}
          variant="ghost"
          size="sm"
          tooltipText=""
          class="absolute end-3 top-3"
          on:click={requestClose}
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
        </IconButton>
      {/if}

      {#if title}
        <h2 id={titleId} class="pe-10 {titleClass}">{title}</h2>
      {/if}
      {#if description}
        <p id={descriptionId} class={descriptionClass}>{description}</p>
      {/if}

      <div class="mt-4">
        <slot />
      </div>

      {#if $$slots.footer}
        <div class="mt-6 flex flex-wrap justify-end gap-3">
          <slot name="footer" />
        </div>
      {/if}
    </section>
  </div>
{/if}

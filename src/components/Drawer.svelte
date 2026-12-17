<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A panel that slides in from the side. It is a modal dialog: focus is held,
   * the page does not scroll, Escape closes it, and focus returns to whatever
   * opened it. Use it for navigation or a long filter form on a phone.
   */
  import { TABBABLE } from '../floating.js';
  import { fade, sheet } from '../motion.js';
  import { closeOverlay, isTopModal, isTopOverlay, openOverlay } from '../overlay-stack.js';
  import { scrollLock } from '../scroll-lock.js';
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import IconButton from './IconButton.svelte';

  export let open = false;
  export let title = '';
  export let description = '';
  export let side = 'right';
  export let size = 'md';
  export let closeLabel = 'Close';
  export let closeOnBackdrop = true;
  export let closeOnEscape = true;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const titleId = `ui-drawer-title-${uid}`;
  const descriptionId = `ui-drawer-description-${uid}`;
  const sizes = { sm: 'max-w-xs', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl' };

  let panel;
  let lastFocused = null;
  let wasOpen = false;

  function focusables() {
    if (!panel) return [];
    return [...panel.querySelectorAll(TABBABLE)].filter(
      (element) => element.offsetParent !== null || element === document.activeElement,
    );
  }

  const token = {};

  async function activate() {
    openOverlay(token, { modal: true });
    lastFocused = typeof document !== 'undefined' ? document.activeElement : null;
    await tick();
    panel?.focus({ preventScroll: true });
  }

  function deactivate() {
    closeOverlay(token);
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus({ preventScroll: true });
    lastFocused = null;
  }

  $: if (open && !wasOpen) {
    wasOpen = true;
    void activate();
  }
  $: if (!open && wasOpen) {
    wasOpen = false;
    deactivate();
  }

  // Unmounted while open (a route change, say): focus goes back to the opener
  // instead of falling to the page, as it does from Modal.
  onDestroy(() => {
    if (wasOpen) deactivate();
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
      panel?.focus({ preventScroll: true });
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
  <div use:scrollLock class="fixed inset-0 z-modal">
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
    <div
      bind:this={panel}
      in:sheet={{ side: side === 'left' ? 'left' : 'right' }}
      out:sheet={{ side: side === 'left' ? 'left' : 'right' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      tabindex="-1"
      class="absolute inset-y-0 {side === 'left'
        ? 'left-0 border-r'
        : 'right-0 border-l'} w-full overflow-y-auto border-line bg-canvas p-6 text-ink shadow-overlay outline-none {sizes[
        size
      ] || sizes.md} {className}"
    >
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

      {#if title}
        <h2 id={titleId} class="pe-10 text-lg font-bold tracking-tight">{title}</h2>
      {/if}
      {#if description}
        <p id={descriptionId} class="mt-1.5 text-xs leading-relaxed text-ink-soft">{description}</p>
      {/if}

      <div class="mt-4">
        <slot />
      </div>

      {#if $$slots.footer}
        <div class="mt-6 flex flex-wrap justify-end gap-3">
          <slot name="footer" />
        </div>
      {/if}
    </div>
  </div>
{/if}

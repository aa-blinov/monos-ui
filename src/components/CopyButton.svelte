<script context="module">
  /**
   * Writes text to the clipboard. The async API needs a secure context and a
   * permission; an older browser or an embedded view still copies through a
   * selected, invisible field.
   */
  export async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Selecting the hidden field moves focus; it is put back afterwards so a
      // keyboard user stays on the button they pressed.
      const before = document.activeElement;
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        before?.focus?.();
        return ok;
      } catch {
        before?.focus?.();
        return false;
      }
    }
  }
</script>

<script>
  /**
   * A button that copies `text` and says so. The icon turns into a check for
   * `resetAfter` ms and a polite live region announces `copiedLabel`, so the
   * confirmation reaches a screen reader as well as the eye.
   *
   * With `iconOnly` the button is square and `label` is its name and tooltip;
   * otherwise the label is written next to the icon.
   */
  import { createEventDispatcher, onDestroy } from 'svelte';
  import { tooltip } from '../tooltip.js';

  export let text = '';
  export let label = 'Copy';
  export let copiedLabel = 'Copied';
  export let failedLabel = 'Could not copy';
  export let iconOnly = true;
  export let size = 'sm';
  export let variant = 'ghost';
  export let resetAfter = 1800;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let state = 'idle';
  let timer = null;

  const heights = { sm: 'h-7', md: 'h-9', lg: 'h-11' };
  const squares = { sm: 'w-7', md: 'w-9', lg: 'w-11' };

  $: current = state === 'copied' ? copiedLabel : state === 'failed' ? failedLabel : label;

  async function copy() {
    const value = typeof text === 'function' ? text() : text;
    const ok = await copyText(String(value ?? ''));
    state = ok ? 'copied' : 'failed';
    dispatch(ok ? 'copy' : 'error', value);
    clearTimeout(timer);
    timer = setTimeout(() => (state = 'idle'), resetAfter);
  }

  onDestroy(() => clearTimeout(timer));
</script>

<button
  type="button"
  aria-label={iconOnly ? current : undefined}
  use:tooltip={iconOnly ? current : ''}
  class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-ui text-xs transition-colors duration-fast max-sm:h-11 touch:h-11 {heights[
    size
  ] || heights.sm} {iconOnly ? `${squares[size] || squares.sm} max-sm:w-11 touch:w-11` : 'px-2.5'} {variant ===
  'outline'
    ? 'border border-line hover:border-line-strong'
    : 'hover:bg-surface-2'} {state === 'copied'
    ? 'text-success-text'
    : state === 'failed'
      ? 'text-danger-text'
      : 'text-ink-soft hover:text-ink'} {className}"
  on:click={copy}
>
  {#if state === 'copied'}
    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m20 6-11 11-5-5"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  {:else}
    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="1.5" stroke="currentColor" stroke-width="1.7" />
      <path
        d="M15 9V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
      />
    </svg>
  {/if}
  {#if !iconOnly}<span>{current}</span>{/if}
</button>
<!-- Outside the button: a button's content is presentational, so a live region
     inside it is not reliably announced, and it would repeat in the name. -->
<span class="sr-only" role="status" aria-live="polite">{state === 'idle' ? '' : current}</span>

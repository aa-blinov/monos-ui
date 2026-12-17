<script>
  /**
   * A floating button that appears once the page has scrolled past `threshold`
   * pixels and returns the user to the top smoothly (instantly under reduced motion).
   */
  import { onDestroy, onMount } from 'svelte';
  import { reducedMotion } from '../motion.js';

  export let threshold = 320;
  export let label = 'Back to top';
  export let fixed = true;

  let className = '';
  export { className as class };

  let visible = false;

  function onScroll() {
    if (typeof window === 'undefined') return;
    visible = window.scrollY >= threshold;
  }

  function scrollTop() {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  onMount(() => {
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  });

  onDestroy(() => {
    if (typeof window !== 'undefined') window.removeEventListener('scroll', onScroll);
  });
</script>

{#if visible || !fixed}
  <button
    type="button"
    aria-label={label}
    on:click={scrollTop}
    class="{fixed
      ? 'fixed bottom-6 end-6 z-menu'
      : 'inline-flex'} inline-flex h-10 w-10 items-center justify-center rounded-ui border border-line-strong bg-surface text-ink shadow-lift transition-colors duration-fast hover:border-ink-soft hover:bg-surface-2 max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11 {className}"
  >
    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 19V5m0 0-6 6m6-6 6 6"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
{/if}

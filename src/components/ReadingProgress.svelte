<script>
  /**
   * A thin reading progress bar pinned to the top of the viewport (or inline
   * when `fixed={false}`). Tracks window scroll or a custom `target` element.
   */
  import { onDestroy, onMount } from 'svelte';

  export let target = null;
  export let fixed = true;
  export let label = 'Reading progress';

  let className = '';
  export { className as class };

  let progress = 0;

  function measure() {
    if (typeof window === 'undefined') return;
    if (target) {
      const max = target.scrollHeight - target.clientHeight;
      progress = max > 0 ? Math.min(100, Math.max(0, (target.scrollTop / max) * 100)) : 0;
    } else {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      progress = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    }
  }

  let boundTarget = null;

  function attach(el) {
    detach();
    boundTarget = el || (typeof window !== 'undefined' ? window : null);
    boundTarget?.addEventListener('scroll', measure, { passive: true });
    window?.addEventListener?.('resize', measure, { passive: true });
    measure();
  }

  function detach() {
    boundTarget?.removeEventListener('scroll', measure);
    if (typeof window !== 'undefined') window.removeEventListener('resize', measure);
    boundTarget = null;
  }

  onMount(() => attach(target));
  $: if (typeof window !== 'undefined' && boundTarget !== (target || window)) attach(target);
  onDestroy(detach);
</script>

<div
  role="progressbar"
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={Math.round(progress)}
  class="{fixed ? 'fixed inset-x-0 top-0 z-modal' : 'relative w-full'} h-0.5 bg-surface-2 {className}"
>
  <div
    class="h-full bg-accent transition-[width] duration-75 motion-reduce:transition-none"
    style="width: {progress}%"
  ></div>
</div>

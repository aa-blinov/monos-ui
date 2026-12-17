<script>
  /**
   * A subtle diagonal repeating text watermark layered over its slot content.
   */
  export let text = 'CONFIDENTIAL';
  export let opacity = 0.08;

  let className = '';
  export { className as class };

  const tiles = [0, 1, 2, 3, 4, 5];
</script>

<div class="relative overflow-hidden {className}">
  <slot />
  <div
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 grid select-none grid-cols-3 items-center justify-items-center gap-6 overflow-hidden"
    style="opacity: {opacity};"
  >
    {#each tiles as tile (tile)}
      <span class="-rotate-12 whitespace-nowrap text-xs font-bold uppercase tracking-widest text-ink">{text}</span>
    {/each}
  </div>
</div>

<script>
  /**
   * A responsive container that preserves a fixed width-to-height ratio.
   */
  export let ratio = 16 / 9;

  let className = '';
  export { className as class };
</script>

<div class="relative w-full overflow-hidden {className}" style="aspect-ratio: {ratio};">
  <slot />
</div>

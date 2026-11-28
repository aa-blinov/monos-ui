<script>
  /**
   * Text that a screen reader hears and a sighted reader does not see: a label
   * for an icon, a hint, the words behind a glyph. It is clipped, not
   * `display: none`, so it stays in the accessibility tree.
   *
   * With `focusable` it becomes visible while focus is inside it, which is the
   * skip-link pattern. Give `href` and the component is that link itself;
   * without `href` it wraps whatever focusable content the slot holds. `as`
   * picks the element for the plain case and defaults to a `span`, so it can sit
   * inside a button or a sentence.
   */
  export let as = 'span';
  export let focusable = false;
  export let href = '';

  let className = '';
  export { className as class };

  const shown =
    'focus:not-sr-only focus-within:not-sr-only focus:fixed focus-within:fixed focus:start-3 focus-within:start-3 focus:top-3 focus-within:top-3 focus:z-tooltip focus-within:z-tooltip focus:rounded-ui focus-within:rounded-ui focus:border focus-within:border focus:border-line focus-within:border-line focus:bg-canvas focus-within:bg-canvas focus:px-3 focus-within:px-3 focus:py-2 focus-within:py-2 focus:text-sm focus-within:text-sm focus:text-ink focus-within:text-ink focus:shadow-lift focus-within:shadow-lift';
</script>

{#if focusable && href}
  <a {href} class="sr-only {shown} {className}" {...$$restProps}><slot /></a>
{:else if focusable}
  <div class="sr-only {shown} {className}" {...$$restProps}><slot /></div>
{:else}
  <svelte:element this={as} class="sr-only {className}" {...$$restProps}><slot /></svelte:element>
{/if}

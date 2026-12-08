<script>
  /**
   * A surface. `interactive` lifts it by half a pixel and deepens the border on
   * hover, and makes the card a button (Enter and Space included). `selected`
   * keeps it marked without a fill. The element is `div` by default, so a card
   * can be a link, a button or a section.
   */
  export let as = 'div';
  export let padding = 'md';
  export let interactive = false;
  export let selected = false;
  export let bare = false;

  let className = '';
  export { className as class };

  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  $: classes = bare
    ? `relative block rounded-ui ${interactive ? 'cursor-pointer transition duration-fast' : ''} ${paddings[padding] ?? paddings.md} ${className}`
    : `relative block rounded-ui border bg-surface text-ink shadow-rest ${selected ? 'border-accent-text' : 'border-line'} ${interactive ? `cursor-pointer transition duration-fast hover:-translate-y-0.5 ${selected ? 'hover:border-accent-text' : 'hover:border-line-strong'} hover:shadow-lift motion-reduce:hover:translate-y-0` : ''} ${paddings[padding] ?? paddings.md} ${className}`;

  function onKeydown(event) {
    if (as === 'button' || as === 'a') return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  }
</script>

{#if interactive}
  <svelte:element
    this={as}
    role={as === 'button' || as === 'a' ? undefined : 'button'}
    tabindex={as === 'button' || as === 'a' ? undefined : 0}
    class={classes}
    on:click
    on:keydown={onKeydown}
    on:focus
    on:blur
    on:contextmenu
    on:dragstart
    on:dragend
    on:dragover
    on:dragleave
    on:drop
    {...$$restProps}
  >
    <slot />
  </svelte:element>
{:else}
  <svelte:element
    this={as}
    role={as === 'button' || as === 'a' ? undefined : 'group'}
    class={classes}
    on:click
    on:contextmenu
    on:dragstart
    on:dragend
    on:dragover
    on:dragleave
    on:drop
    {...$$restProps}
  >
    <slot />
  </svelte:element>
{/if}

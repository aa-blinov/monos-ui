<script>
  /**
   * An icon-only button. The name is always in `label`; the tooltip repeats it
   * unless `tooltip` says otherwise. The icon comes through the default slot
   * and should be 16px with strokeWidth 1.7.
   *
   * With `href` it is a link (a settings cog that opens a page). A disabled link
   * loses its `href` and says `aria-disabled`; `pressed` belongs to a button only.
   *
   * variant: outline | ghost
   * size:    sm | md | lg | xl
   * `round` draws the circle instead of the one radius.
   */
  import { tooltip } from '../tooltip.js';

  export let label;
  export let tooltipText = undefined;

  $: tip = tooltipText === undefined ? label : tooltipText;
  export let variant = 'outline';
  export let size = 'md';
  export let type = 'button';
  export let disabled = false;
  export let pressed = undefined;
  export let bare = false;
  export let round = false;
  /** @type {string | null | undefined} */
  export let href = undefined;
  /** @type {string | undefined} */
  export let target = undefined;
  /** @type {string | undefined} */
  export let rel = undefined;

  let className = '';
  export { className as class };

  const sizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
    xl: 'h-16 w-16',
  };

  const variants = {
    outline: 'border border-line-control text-ink-soft hover:border-ink-faint hover:text-ink',
    ghost: 'text-ink-soft hover:bg-surface hover:text-ink',
  };

  $: shape = round ? 'rounded-full' : 'rounded-ui';
  $: base = bare
    ? `inline-flex items-center justify-center ${shape} transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30`
    : `inline-flex items-center justify-center ${shape} transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-30 max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11`;
  $: isLink = href != null;
  // A new tab must not hand the opened page a handle on this one.
  $: linkRel = rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);
  $: attributes = isLink
    ? {
        href: disabled ? undefined : href,
        target: disabled ? undefined : target,
        rel: disabled ? undefined : linkRel,
        // Without href an anchor is no longer a link to assistive technology, so it says so itself.
        role: disabled ? 'link' : undefined,
        tabindex: disabled ? '-1' : undefined,
        'aria-disabled': disabled ? 'true' : undefined,
      }
    : { type, disabled, 'aria-pressed': pressed === undefined ? undefined : pressed };
  $: active =
    !bare && pressed
      ? 'bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] text-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]'
      : '';
</script>

<svelte:element
  this={isLink ? 'a' : 'button'}
  {...attributes}
  aria-label={label}
  on:click|capture={(event) => {
    // A disabled link still receives clicks, which a disabled button would not.
    if (!(isLink && disabled)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }}
  class="{base} {isLink && disabled ? 'cursor-not-allowed opacity-30' : ''} {bare ? '' : sizes[size] || sizes.md} {bare
    ? ''
    : variants[variant] || variants.outline} {active} {className}"
  use:tooltip={tip}
  on:click
  on:focus
  on:blur
  on:keydown
  {...$$restProps}
>
  <slot />
</svelte:element>

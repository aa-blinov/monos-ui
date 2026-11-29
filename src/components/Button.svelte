<svelte:options accessors />

<script>
  /**
   * A button with a clear rank. One filled main action per view (`primary`, or
   * `danger` when the main action destroys something), a framed `secondary`
   * beside it, and words with a hover plate (`text`, `quiet`) for everything
   * lower, such as an Undo inside a sentence.
   *
   * A filled button keeps its fill on hover and press, so its text never drops
   * below AA: hover adds a halo, press sinks it slightly.
   *
   * With `href` it is a link drawn as a button, for an action that goes
   * somewhere ("See pricing"). A disabled or busy link loses its `href` and says
   * `aria-disabled`, since an anchor has no `disabled`.
   *
   * variant: primary | secondary | text | quiet | danger
   * size:    sm | md | lg
   */
  import Spinner from './Spinner.svelte';

  export let variant = 'primary';
  export let size = 'md';
  export let type = 'button';
  export let disabled = false;
  export let loading = false;
  export let loadingLabel = 'Working';
  export let full = false;
  /** @type {string | null | undefined} */
  export let href = undefined;
  /** @type {string | undefined} */
  export let target = undefined;
  /** @type {string | undefined} */
  export let rel = undefined;
  /** @type {string | boolean | undefined} */
  export let download = undefined;

  // The DOM node, for a parent that has to give it focus (an alert dialog focuses Cancel);
  // the anchor when the button is a link.
  export let buttonEl = null;

  let className = '';
  export { className as class };

  const sizes = {
    sm: 'min-h-7 text-xs',
    md: 'min-h-9 text-sm',
    lg: 'min-h-11 text-sm',
  };
  const padding = { sm: 'px-3', md: 'px-4', lg: 'px-5' };

  // High contrast drops fills, so a filled button names system colours there and
  // keeps its rank; word buttons carry a transparent border that the mode draws.
  const filled =
    'border font-bold text-canvas active:scale-[0.98] disabled:active:scale-100 forced-colors:[forced-color-adjust:none] forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]';
  const plate = 'border border-transparent hover:bg-surface active:bg-surface-2';
  const variants = {
    primary: `${filled} border-ink bg-ink hover:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ui-ink)_18%,transparent)]`,
    secondary: `border border-line-control font-normal text-ink hover:border-ink-faint hover:bg-surface active:bg-surface-2`,
    text: `font-bold text-ink ${plate}`,
    quiet: `font-medium normal-case tracking-normal text-ink-soft hover:text-ink active:text-ink ${plate}`,
    danger: `${filled} border-danger-text bg-danger-text hover:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ui-danger)_22%,transparent)]`,
  };

  // Tailwind orders utilities by value, not by where they sit in the class
  // string, so a host's `px-0` or `justify-start` would lose to the kit's own
  // `px-3` or `justify-center`. The kit leaves those two out when the host
  // names them.
  $: ownPadding = /(^|\s)!?-?(p|px)-/.test(className);
  $: ownJustify = /(^|\s)!?justify-/.test(className);
  $: base = `inline-flex items-center ${ownJustify ? '' : 'justify-center'} gap-2 rounded-ui uppercase tracking-widest transition-[color,background-color,border-color,box-shadow,transform] duration-fast max-sm:min-h-11 touch:min-h-11`;
  // A busy button is not a disabled one, so it keeps full contrast; the spinner says it is working.
  // An anchor has no :disabled, so a disabled link takes the look directly.
  // A null href is no href, as a host passing an optional URL through means it.
  $: isLink = href != null;
  $: inert = disabled || loading;
  $: state = loading
    ? 'cursor-wait'
    : isLink && disabled
      ? 'cursor-not-allowed opacity-30'
      : 'disabled:cursor-not-allowed disabled:opacity-30';
  // `disabled:active:scale-100` never matches an anchor, so an inert link drops the press itself.
  $: look =
    isLink && inert
      ? (variants[variant] || variants.primary).replace('active:scale-[0.98]', '')
      : variants[variant] || variants.primary;
  // The attribute is a flag or a file name; written as "true" or "false" it would name the file.
  $: downloadAttribute = download === true ? '' : download === false || download == null ? undefined : download;
  // A tab of the host's own choosing must not hand the opened page a handle on this one.
  $: linkRel = rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);
  $: attributes = isLink
    ? {
        href: inert ? undefined : href,
        target: inert ? undefined : target,
        rel: inert ? undefined : linkRel,
        download: inert ? undefined : downloadAttribute,
        // Without href an anchor is no longer a link to assistive technology, so it says so itself;
        // a busy one stays focusable, as a busy button does.
        role: inert ? 'link' : undefined,
        tabindex: disabled ? '-1' : loading ? '0' : undefined,
        'aria-disabled': inert ? 'true' : undefined,
      }
    : { type, disabled, 'aria-disabled': loading ? 'true' : undefined };
</script>

<svelte:element
  this={isLink ? 'a' : 'button'}
  bind:this={buttonEl}
  {...attributes}
  aria-busy={loading ? 'true' : undefined}
  on:click|capture={(event) => {
    // A busy button keeps focus (it is not disabled) but does nothing again; a
    // disabled link still receives clicks, which a disabled button would not.
    if (!loading && !(isLink && disabled)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }}
  class="{base} {sizes[size] || sizes.md} {ownPadding ? '' : padding[size] || padding.md} {look} {state} {full
    ? 'w-full'
    : ''} {className}"
  on:click
  on:focus
  on:blur
  on:keydown
  {...$$restProps}
>
  {#if loading}
    <Spinner size={size === 'sm' ? 'sm' : 'md'} label={loadingLabel} />
  {:else}
    <slot name="icon" />
  {/if}
  <span class="inline-flex min-w-0 flex-1 items-center [justify-content:inherit] gap-2 truncate"><slot /></span>
  <slot name="trailing" />
</svelte:element>

<script>
  /**
   * A text link outside `Prose`: a "Forgot password?" under a field, a "Terms"
   * in a footer line, a "Read more" after a card's text. It is drawn the way
   * `Prose` draws its links, so the two read as one.
   *
   * `external` opens a new tab, which a reader should know before they press:
   * the arrow is only a picture, so `externalLabel` says it in words to a screen
   * reader. The kit never guesses from the URL; the host knows what is external.
   *
   * tone:      ink | soft | accent
   * underline: always | hover
   */
  /** @type {string} */
  export let href;
  export let tone = 'ink';
  export let underline = 'always';
  export let external = false;
  export let externalLabel = 'opens in a new tab';
  /** @type {string | undefined} */
  export let rel = undefined;

  let className = '';
  export { className as class };

  const tones = {
    ink: 'text-ink decoration-line-strong hover:decoration-ink',
    soft: 'text-ink-soft decoration-line-strong hover:text-ink hover:decoration-ink',
    accent: 'text-accent-text decoration-line-strong hover:decoration-current',
  };
  const underlines = {
    always: 'underline',
    hover: 'no-underline hover:underline',
  };

  $: linkRel = rel ?? (external ? 'noopener noreferrer' : undefined);
</script>

<a
  {href}
  target={external ? '_blank' : undefined}
  rel={linkRel}
  class="rounded-[2px] underline-offset-[0.2em] transition-[color,text-decoration-color] duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {tones[
    tone
  ] || tones.ink} {underlines[underline] || underlines.always} {className}"
  on:click
  on:focus
  on:blur
  on:keydown
  {...$$restProps}
  ><slot />{#if external}<svg
      class="ms-0.5 inline-block h-[0.75em] w-[0.75em] align-baseline"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      ><path
        d="M7 17 17 7M9 7h8v8"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      /></svg
    ><span class="sr-only">{` (${externalLabel})`}</span>{/if}</a
>

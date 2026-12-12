<script>
  /**
   * The way back: a chevron and a word in one quiet button, for the top of a
   * sub-screen. It is a button by default (the host owns the history), or a
   * link with `href`. The chevron points to the reading start, so it flips in
   * right-to-left text. `label` names it and is shown unless the default slot
   * replaces the word.
   */
  import { createEventDispatcher } from 'svelte';

  export let label = 'Back';
  /** @type {string | undefined} */
  export let href = undefined;
  /** @type {string | undefined} */
  export let target = undefined;
  /** @type {string | undefined} */
  export let rel = undefined;
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();

  $: isLink = href != null;
  $: linkRel = rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);
</script>

<svelte:element
  this={isLink ? 'a' : 'button'}
  href={isLink && !disabled ? href : undefined}
  target={isLink ? target : undefined}
  rel={isLink ? linkRel : undefined}
  type={isLink ? undefined : 'button'}
  disabled={isLink ? undefined : disabled}
  aria-disabled={isLink && disabled ? 'true' : undefined}
  role={isLink && disabled ? 'link' : undefined}
  tabindex={isLink && disabled ? '-1' : undefined}
  class="inline-flex min-h-9 touch:min-h-11 items-center gap-1.5 rounded-ui px-2.5 text-sm font-semibold transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {disabled
    ? 'cursor-not-allowed opacity-30'
    : 'text-ink-soft hover:bg-surface hover:text-ink'} {className}"
  on:click={(event) => {
    if (isLink && disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    dispatch('click', event);
  }}
  on:focus
  on:blur
  on:keydown
  {...$$restProps}
>
  <svg class="h-4 w-4 shrink-0 rtl:rotate-180" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    ><path
      d="m14.5 5.5-6 6.5 6 6.5"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    /></svg
  >
  <slot>{label}</slot>
</svelte:element>

<script>
  /**
   * A numbered reference to a note, inside a Footnotes. `note` is the note's
   * text; `id` names a note in the Footnotes' `notes`, or ties several
   * references to one note. Without either, the reference has nothing to point
   * at and renders nothing.
   *
   * The number links to the note, and the note links back. A screen reader
   * hears "Footnote 3" rather than a bare digit. With the Footnotes' `preview`,
   * the note also shows beside the reference on hover and keyboard focus; it is
   * a convenience, since the list always holds the text.
   */
  import { getContext, onDestroy } from 'svelte';
  import { FOOTNOTES } from '../footnotes.js';
  import HoverCard from './HoverCard.svelte';

  export let id = '';
  export let note = '';

  let className = '';
  export { className as class };

  const context = getContext(FOOTNOTES);
  const key = id || note;
  const handle = context && key ? context.register(key, note) : null;
  const entries = context?.entries;
  const settings = context?.settings;

  $: handle?.setNote(note);
  $: entry = handle && $entries ? $entries.find((item) => item.refs.some((ref) => ref.id === handle.id)) : null;
  $: text = entry ? entry.note || $settings?.notes?.[entry.key] || '' : '';
  $: name = entry ? ($settings?.refLabel || ((n) => `Footnote ${n}`))(entry.number) : '';

  const linkClass =
    'scroll-mt-20 rounded-ui px-0.5 font-bold tabular-nums text-accent-text no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]';

  // The registry orders notes by where their references sit in the page.
  let anchor;
  $: if (anchor) handle?.attach(anchor);

  onDestroy(() => handle?.unregister());
</script>

<!-- The tags hug: whitespace inside the sup would render as a space before the
     punctuation that follows the reference. -->
{#if entry}{#if $settings?.preview && text}<sup class="ui-footnote-ref {className}"
      ><HoverCard width="sm"
        ><a slot="trigger" bind:this={anchor} id={handle.id} href="#{entry.noteId}" aria-label={name} class={linkClass}
          >{entry.number}</a
        ><span class="block text-xs leading-relaxed text-ink-soft">{text}</span></HoverCard
      ></sup
    >{:else}<sup class="ui-footnote-ref {className}"
      ><a bind:this={anchor} id={handle.id} href="#{entry.noteId}" aria-label={name} class={linkClass}>{entry.number}</a
      ></sup
    >{/if}{/if}

<style>
  /* A raised number would push its line apart; this keeps the leading even. */
  .ui-footnote-ref {
    line-height: 0;
  }
</style>

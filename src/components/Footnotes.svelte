<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Notes for a text: wrap the body, put a FootnoteRef where a note belongs,
   * and the numbered list appears at the end. Notes are numbered in the order
   * of their first references in the text, also when a reference appears
   * later behind an {#if}; two references to the same `id` share one note, and
   * the note links back to each of them.
   *
   *   <Footnotes notes={{ source: 'The 1970 survey, page 12.' }}>
   *     <p>Most beds were dug by hand<FootnoteRef id="source" />.</p>
   *     <p>Rain came late<FootnoteRef note="Records start in 1950." />.</p>
   *   </Footnotes>
   *
   * A reference carries its text in `note`, or names a key in `notes`.
   * `preview` shows a note beside its reference on hover and keyboard focus.
   * The list is a section named by `heading`; `refLabel(n)` names a
   * reference ("Footnote 3") and `backLabel(n, k)` names the way back
   * ("Back to reference 3", with the occurrence when a note has several).
   */
  import { setContext } from 'svelte';
  import { writable } from 'svelte/store';
  import { FOOTNOTES, createFootnotes } from '../footnotes.js';

  export let notes = {};
  export let heading = 'Notes';
  export let headingLevel = 2;
  export let preview = false;
  export let refLabel = (n) => `Footnote ${n}`;
  export let backLabel = (n, occurrence, total) =>
    total > 1 ? `Back to reference ${n}, occurrence ${occurrence}` : `Back to reference ${n}`;

  let className = '';
  export { className as class };

  const uid = ++counter;
  const headingId = `ui-fn-heading-${uid}`;
  const registry = createFootnotes(uid);
  const entries = registry.entries;

  // The references read these through the context, so a new label, note text
  // or preview setting reaches them without a remount.
  const settings = writable({ refLabel, preview, notes });
  $: settings.set({ refLabel, preview, notes });

  setContext(FOOTNOTES, { register: registry.register, entries, settings });

  $: textOf = (entry) => entry.note || notes?.[entry.key] || '';
  $: tag = `h${Math.min(6, Math.max(2, Number(headingLevel) || 2))}`;
</script>

<div class={className}>
  <slot />
  {#if $entries.length}
    <section aria-labelledby={headingId} class="mt-10 border-t border-line pt-4 text-sm text-ink-soft">
      <svelte:element this={tag} id={headingId} class="text-xs uppercase tracking-widest text-ink-faint"
        >{heading}</svelte:element
      >
      <ol class="mt-3 list-decimal space-y-2 ps-8 marker:tabular-nums">
        {#each $entries as entry (entry.key)}
          <li id={entry.noteId} class="ui-footnote scroll-mt-20 rounded-ui ps-1">
            <span>{textOf(entry)}</span>
            {#each entry.refs as ref (ref.id)}
              <a
                href="#{ref.id}"
                aria-label={backLabel(entry.number, ref.occurrence, entry.refs.length)}
                class="ms-1 inline-flex items-baseline rounded-ui px-0.5 text-ink-faint no-underline transition-colors duration-fast hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
              >
                <svg class="h-3 w-3 self-center rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                {#if entry.refs.length > 1}<sup class="tabular-nums">{ref.occurrence}</sup>{/if}
              </a>
            {/each}
          </li>
        {/each}
      </ol>
    </section>
  {/if}
</div>

<style>
  /* The note a reference just jumped to is marked, so the eye finds it. */
  .ui-footnote:target {
    background: var(--ui-surface);
    color: var(--ui-ink);
  }
</style>

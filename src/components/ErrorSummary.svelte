<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * The errors of a form in one place, above it, each a link to its field (the
   * GOV.UK pattern). Activating a link scrolls to the field and focuses it, or
   * the first control of a group. Nothing renders while there are no errors.
   *
   * `errors` is `{ id, message }[]`, or a `{ [name]: message }` map whose names
   * become ids through `idFor(name)`. Pass `form` (from `createForm`) instead to
   * read its errors and ids; the form then leaves focus to the summary.
   *
   * The summary takes focus when `focusKey` changes while it has errors (with
   * `form`, on each submit that fails), so a screen reader reads its heading and
   * list at once; a later edit that changes the list does not move focus. With
   * `focusOnMount` it also takes focus when it first appears with errors, for a
   * page a server sent back after a submit without scripts.
   *
   * `title` is the heading ("There is a problem"), `description` an optional
   * line under it, and `headingLevel` its rank.
   */
  import { tick } from 'svelte';
  import { get } from 'svelte/store';
  import { focusField } from '../form.js';

  /** @type {{ id: string; message: string }[] | Record<string, string>} */
  export let errors = [];
  /** @type {FormApi | null} */
  export let form = null;
  export let idFor = (name) => name;
  export let title = 'There is a problem';
  export let description = '';
  export let headingLevel = 2;
  export let focusKey = undefined;
  export let focusOnMount = false;

  let className = '';
  export { className as class };

  const uid = ++counter;
  const titleId = `ui-error-summary-title-${uid}`;
  let box;

  // A form's own stores, when one is given; null stores read as undefined.
  $: formErrors = form ? form.errors : null;
  $: formAttempts = form ? form.attempts : null;
  $: source = form ? $formErrors || {} : errors;
  $: resolve = form ? form.idFor || idFor : idFor;
  $: list = normalise(source, resolve);
  $: key = form ? $formAttempts : focusKey;

  function normalise(value, toId) {
    if (Array.isArray(value)) {
      return value
        .filter((item) => item && item.message)
        .map((item) => ({ id: item.id, message: String(item.message) }));
    }
    if (value && typeof value === 'object') {
      return Object.entries(value)
        .filter(([, message]) => message)
        .map(([name, message]) => ({ id: toId(name), message: String(message) }));
    }
    return [];
  }

  // The order the fields stand in on the page, so the list reads like the form.
  $: ordered = order(list);
  function order(items) {
    if (typeof document === 'undefined' || items.length < 2) return items;
    const at = (item) => document.getElementById(item.id);
    return [...items].sort((a, b) => {
      const first = at(a);
      const second = at(b);
      if (!first || !second) return 0;
      return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  // The key the summary started with, read directly: `key` above is reactive
  // and still undefined here, which made the first check look like a submit,
  // so a summary that mounted on a blur error took focus.
  let lastKey = form ? get(form.attempts) : focusKey;
  let mounted = false;
  $: maybeFocus(key, list.length);

  async function maybeFocus(next, count) {
    const first = !mounted;
    mounted = true;
    const changed = next !== lastKey;
    lastKey = next;
    if (!count) return;
    // With a form, the summary takes focus for a failed attempt nothing has
    // handled yet: on a change of key, or on mounting just after the attempt
    // that put errors on the page. A summary that mounts on a blur finds no
    // such attempt and leaves focus where the person is.
    const take = form ? form.claim(next) || (first && focusOnMount) : changed || (first && focusOnMount);
    if (!take) return;
    // The box may mount in this same update; it can take focus once it is there.
    await tick();
    box?.focus({ preventScroll: true });
    // The middle of the window, not its top, where a sticky header would cover it.
    box?.scrollIntoView?.({ block: 'center' });
  }

  function follow(event, id) {
    if (focusField(id)) event.preventDefault();
  }
</script>

{#if ordered.length}
  <div
    bind:this={box}
    role="region"
    tabindex="-1"
    aria-labelledby={titleId}
    class="rounded-ui border-2 border-danger-text bg-canvas p-4 text-ink outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] sm:p-5 {className}"
  >
    <svelte:element this={`h${Math.min(6, Math.max(1, headingLevel))}`} id={titleId} class="text-sm font-bold text-ink">
      {title}
    </svelte:element>
    {#if description}
      <p class="mt-1 text-xs text-ink-soft">{description}</p>
    {/if}
    <ul class="mt-3 space-y-1.5 text-sm">
      {#each ordered as item (`${item.id}:${item.message}`)}
        <li>
          <!-- A message keeps its own direction, so an English sentence stays whole on a right-to-left page. -->
          <a
            dir="auto"
            href="#{item.id}"
            class="text-danger-text underline underline-offset-2 transition-colors duration-fast hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
            on:click={(event) => follow(event, item.id)}>{item.message}</a
          >
        </li>
      {/each}
    </ul>
  </div>
{/if}

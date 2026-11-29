<script context="module">
  let counter = 0;

  // A heading without an id gets one from its words, so its link can be shared.
  function slug(text) {
    return (
      String(text)
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'section'
    );
  }
</script>

<script>
  /**
   * The sections of a page, with the one being read marked. Give `items`
   * (`{ id, label, level }[]`), or a `container` (an element or a selector)
   * whose headings at `levels` are collected; a collected heading without an
   * id is given one from its words.
   *
   * The section whose heading has passed the top of the window (less
   * `offset`, the height of a sticky header) is marked with
   * aria-current="location", and at the bottom of the page the last one is.
   * A link scrolls to its heading (smoothly unless reduced motion is asked
   * for), adds the hash to the address as a link does, and moves focus to the
   * heading, so a keyboard and a screen reader carry on from there.
   *
   * collapse: auto | always | never
   *
   * With `auto`, a phone gets a disclosure button named `label` that shows the
   * list; wider screens show the list. `label` also names the navigation.
   * Call `refresh()` after the headings change.
   */
  import { onDestroy, onMount, tick } from 'svelte';
  import { reducedMotion } from '../motion.js';

  export let items = null;
  export let container = null;
  export let levels = [2, 3];
  export let label = 'On this page';
  export let offset = 80;
  export let collapse = 'auto';
  export let current = '';

  let className = '';
  export { className as class };

  const uid = ++counter;
  const listId = `ui-toc-list-${uid}`;

  let collected = [];
  let expanded = false;
  let mounted = false;
  let observer = null;
  let frame = 0;
  let destroyed = false;

  $: entries = (Array.isArray(items) ? items : collected).filter((item) => item && item.id);
  $: lowest = entries.length ? Math.min(...entries.map((item) => Number(item.level) || 2)) : 2;
  $: indent = (item) => Math.max(0, (Number(item.level) || lowest) - lowest);
  $: buttonShown = collapse === 'always' ? '' : collapse === 'auto' ? 'sm:hidden' : 'hidden';
  $: listShown = collapse === 'never' || expanded ? '' : collapse === 'auto' ? 'max-sm:hidden' : 'hidden';

  function root() {
    if (typeof document === 'undefined' || !container) return null;
    return typeof container === 'string' ? document.querySelector(container) : container;
  }

  function collect() {
    const box = root();
    if (!box) return [];
    const selector = levels.map((level) => `h${level}`).join(',');
    const used = new Set();
    return [...box.querySelectorAll(selector)].map((heading) => {
      if (!heading.id) {
        let id = slug(heading.textContent);
        let n = 2;
        while (used.has(id) || document.getElementById(id)) id = `${slug(heading.textContent)}-${n++}`;
        heading.id = id;
      }
      used.add(heading.id);
      // A page opened at #id scrolls the heading to the top, under a sticky
      // header; the margin keeps it in view. A margin the host set is kept.
      if (!heading.style.scrollMarginTop) heading.style.scrollMarginTop = `${offset}px`;
      return { id: heading.id, label: heading.textContent.trim(), level: Number(heading.tagName.slice(1)) };
    });
  }

  function headingOf(id) {
    return typeof document === 'undefined' ? null : document.getElementById(id);
  }

  // The marked section: the last heading above the reading line, or the last
  // one when the page cannot scroll further, since a short final section never
  // reaches the line.
  function measure() {
    frame = 0;
    if (!entries.length || typeof window === 'undefined') return;
    const doc = document.documentElement;
    const atEnd = window.innerHeight + window.scrollY >= doc.scrollHeight - 2 && window.scrollY > 0;
    let next = '';
    if (atEnd) next = entries[entries.length - 1].id;
    else {
      for (const item of entries) {
        const heading = headingOf(item.id);
        if (!heading) continue;
        if (heading.getBoundingClientRect().top - offset <= 1) next = item.id;
        else break;
      }
    }
    if (next !== current) current = next;
  }

  function schedule() {
    if (frame || typeof window === 'undefined') return;
    frame = window.requestAnimationFrame ? window.requestAnimationFrame(measure) : (measure(), 0);
  }

  function watch() {
    observer?.disconnect();
    observer = null;
    if (typeof IntersectionObserver === 'undefined') return;
    // A heading crossing the band under the sticky header is the moment the
    // marked section can change; scrolling between crossings changes nothing.
    observer = new IntersectionObserver(schedule, { rootMargin: `-${offset}px 0px -40% 0px`, threshold: [0, 1] });
    for (const item of entries) {
      const heading = headingOf(item.id);
      if (heading) observer.observe(heading);
    }
  }

  export async function refresh() {
    if (!mounted) return;
    // Out of the update that called it: Svelte 4 drops an assignment made while
    // its reactive statements run, so `collected` would never reach `entries`.
    await tick();
    // Gone while it waited: an observer made now would never be disconnected.
    if (destroyed) return;
    if (!Array.isArray(items)) collected = collect();
    await tick();
    if (destroyed) return;
    watch();
    measure();
  }

  $: if (mounted) void refresh(items, container, levels, offset);

  async function go(event, item) {
    // A modified or middle click opens the link elsewhere; that is the browser's job.
    if (
      event.defaultPrevented ||
      event.button > 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const heading = headingOf(item.id);
    if (!heading) return;
    event.preventDefault();
    const top = heading.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
    if (window.location.hash !== `#${item.id}`) window.history?.pushState?.(null, '', `#${item.id}`);
    current = item.id;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    if (collapse !== 'never') expanded = false;
  }

  onMount(() => {
    mounted = true;
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
  });

  onDestroy(() => {
    destroyed = true;
    observer?.disconnect();
    observer = null;
    if (typeof window === 'undefined') return;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    if (frame) window.cancelAnimationFrame?.(frame);
  });
</script>

{#if entries.length}
  <nav aria-label={label} class="text-sm {className}">
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={listId}
      class="flex w-full items-center justify-between gap-2 rounded-ui border border-line px-3 py-2 text-xs uppercase tracking-widest text-ink-soft transition-colors duration-fast hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] {buttonShown}"
      on:click={() => (expanded = !expanded)}
    >
      <span>{label}</span>
      <svg
        class="h-4 w-4 shrink-0 transition-transform duration-fast {expanded ? 'rotate-180' : ''}"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="m6 9 6 6 6-6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <ol id={listId} class="space-y-0.5 border-s border-line max-sm:mt-2 {listShown}">
      {#each entries as item (item.id)}
        <li>
          <a
            href="#{item.id}"
            aria-current={current === item.id ? 'location' : undefined}
            class="-ms-px block border-s-2 py-1 pe-2 leading-snug transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] {current ===
            item.id
              ? 'border-ink font-bold text-ink'
              : 'border-transparent text-ink-soft hover:text-ink'}"
            style="padding-inline-start: {0.75 + indent(item) * 0.875}rem"
            on:click={(event) => go(event, item)}>{item.label}</a
          >
        </li>
      {/each}
    </ol>
  </nav>
{/if}

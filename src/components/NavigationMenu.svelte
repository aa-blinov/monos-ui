<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A site header's navigation. `items` is a list of links (`{ label, href }`)
   * and groups. A group with `children` (`{ label, href, description? }[]`)
   * opens a dropdown; a group with `columns` (`{ heading, links }[]`) opens a
   * mega-menu across the header, with an optional `featured` slot beside the
   * columns (shown when the group sets `featured`).
   *
   * It follows the WAI-ARIA disclosure navigation pattern, not a menu: groups are
   * buttons with `aria-expanded`, links stay links and keep Tab. Left and Right
   * (in the reading direction), Home and End move between the top items; Down
   * opens a group and goes to its first link, Up and Down move through it, and
   * Escape closes it and returns focus. Groups open on click; with a mouse they
   * also open on hover after a short pause. `current` is the href of this page:
   * that link gets `aria-current="page"` and its group is marked.
   *
   * collapseBelow: sm | md | lg
   *
   * Below `collapseBelow` the links fold behind a `menuLabel` button that opens
   * a Drawer with the same tree, groups as disclosures. `logo` and `actions`
   * slots sit at the two ends; `label` names the nav landmark.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { isRtl, logicalKey, viewportWidth } from '../floating.js';
  import { fade, pop } from '../motion.js';
  import Drawer from './Drawer.svelte';

  export let items = [];
  export let current = '';
  export let label = 'Main';
  export let collapseBelow = 'md';
  export let menuLabel = 'Menu';
  export let drawerTitle = 'Menu';
  export let closeLabel = 'Close';
  export let hoverDelay = 120;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const panelId = (index) => `ui-navmenu-${uid}-panel-${index}`;

  let root;
  let openIndex = null;
  let openedByHover = false;
  let alignEnd = false;
  let drawerOpen = false;
  let drawerSide = 'right';
  let drawerOpenGroups = [];
  let hoverTimer = null;

  // Literal classes per breakpoint, so Tailwind keeps them.
  const breakpoints = {
    sm: { bar: 'flex max-sm:hidden', button: 'sm:hidden' },
    md: { bar: 'flex max-md:hidden', button: 'md:hidden' },
    lg: { bar: 'flex max-lg:hidden', button: 'lg:hidden' },
  };
  $: classes = breakpoints[collapseBelow] || breakpoints.md;

  const isGroup = (item) => Boolean(item?.children?.length || item?.columns?.length);
  const linksOf = (item) => (item.columns ? item.columns.flatMap((column) => column.links || []) : item.children || []);
  // Reactive, since the markup reads them and they read `current`.
  $: isCurrent = (link) => Boolean(current) && link?.href === current;
  $: holdsCurrent = (item) => isCurrent(item) || (isGroup(item) && linksOf(item).some((link) => isCurrent(link)));

  function topItems() {
    return root ? [...root.querySelectorAll('[data-nav-top]')] : [];
  }

  function panelLinks(index) {
    const panel = root?.querySelector(`#${panelId(index)}`);
    return panel ? [...panel.querySelectorAll('a[href]')] : [];
  }

  async function openGroup(index, { byHover = false, focusFirst = false } = {}) {
    clearTimeout(hoverTimer);
    // A hover never downgrades an open group: crossing the gap into the panel
    // leaves and re-enters, and a click-pinned group has to stay pinned.
    if (byHover && openIndex === index) return;
    if (openIndex !== index) {
      openIndex = index;
      alignEnd = false;
      dispatch('open', { index, item: items[index] });
    }
    openedByHover = byHover;
    await tick();
    fitPanel(index);
    if (focusFirst) panelLinks(index)[0]?.focus();
  }

  function closeGroup({ returnFocus = false } = {}) {
    clearTimeout(hoverTimer);
    if (openIndex === null) return;
    const index = openIndex;
    openIndex = null;
    openedByHover = false;
    if (returnFocus)
      topItems()
        .find((element) => element.dataset.navIndex === String(index))
        ?.focus();
  }

  // A dropdown near the far edge opens toward the start instead, so it never
  // pushes the page sideways.
  function fitPanel(index) {
    const panel = root?.querySelector(`#${panelId(index)}`);
    if (!panel || panel.dataset.mega) return;
    const box = panel.getBoundingClientRect();
    const rtl = isRtl(root);
    alignEnd = rtl ? box.left < 8 : box.right > viewportWidth() - 8;
  }

  function toggleGroup(index) {
    if (openIndex === index && !openedByHover) closeGroup();
    // A click on a group a hover just opened keeps it open rather than shutting it.
    else openGroup(index);
  }

  const finePointer = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  function onEnter(event, index) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (!finePointer()) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (isGroup(items[index])) openGroup(index, { byHover: true });
      // A group the person clicked open stays open while the pointer wanders.
      else if (openedByHover) closeGroup();
    }, hoverDelay);
  }

  function onLeave(event) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    clearTimeout(hoverTimer);
    if (!openedByHover) return;
    const index = openIndex;
    hoverTimer = setTimeout(() => {
      // Keyboard focus inside the open panel keeps it open, or focus would fall to
      // the page. Only the panel counts: focus resting on the group's own button
      // (after a click) must not keep a hover-opened group from closing.
      const panel = index === null ? null : root?.querySelector(`#${panelId(index)}`);
      if (panel?.contains(document.activeElement)) return;
      closeGroup();
    }, hoverDelay + 180);
  }

  // Focus arriving inside an open panel pins it, as a click does. Focus on the
  // group's own button does not: a click focuses it first, and pinning there
  // would make that same click close the group.
  function onFocusIn(event, index) {
    if (openIndex !== index) return;
    if (root?.querySelector(`#${panelId(index)}`)?.contains(event.target)) openedByHover = false;
  }

  function onTopKeydown(event, index) {
    const tops = topItems();
    const at = tops.indexOf(event.currentTarget);
    const key = logicalKey(event);
    let next = null;
    if (key === 'ArrowRight') next = tops[(at + 1) % tops.length];
    else if (key === 'ArrowLeft') next = tops[(at - 1 + tops.length) % tops.length];
    else if (key === 'Home') next = tops[0];
    else if (key === 'End') next = tops[tops.length - 1];
    else if (key === 'ArrowDown' && isGroup(items[index])) {
      event.preventDefault();
      openGroup(index, { focusFirst: true });
      return;
    } else if (key === 'Escape' && openIndex !== null) {
      event.preventDefault();
      closeGroup({ returnFocus: true });
      return;
    }
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  function onPanelKeydown(event, index) {
    const links = panelLinks(index);
    const at = links.indexOf(document.activeElement);
    let next = null;
    if (event.key === 'ArrowDown') next = links[(at + 1) % links.length];
    else if (event.key === 'ArrowUp') next = at <= 0 ? null : links[at - 1];
    else if (event.key === 'Home') next = links[0];
    else if (event.key === 'End') next = links[links.length - 1];
    else if (event.key === 'Escape') {
      event.preventDefault();
      closeGroup({ returnFocus: true });
      return;
    }
    if (event.key === 'ArrowUp' && at <= 0) {
      event.preventDefault();
      closeGroup({ returnFocus: true });
      return;
    }
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  // Focus that leaves an open group, by Tab or by a click elsewhere, closes it.
  function onFocusOut(event, index) {
    if (openIndex !== index) return;
    const item = event.currentTarget;
    if (event.relatedTarget && item.contains(event.relatedTarget)) return;
    if (!event.relatedTarget) return;
    closeGroup();
  }

  function onWindowPointerDown(event) {
    if (openIndex === null || !root) return;
    if (!root.contains(event.target)) closeGroup();
  }

  function onWindowKeydown(event) {
    if (event.key === 'Escape' && openIndex !== null && !root?.contains(document.activeElement)) closeGroup();
  }

  function openDrawer() {
    drawerSide = root && isRtl(root) ? 'left' : 'right';
    drawerOpenGroups = items
      .map((item, index) => (holdsCurrent(item) && isGroup(item) ? index : null))
      .filter((index) => index !== null);
    drawerOpen = true;
  }

  function toggleDrawerGroup(index) {
    drawerOpenGroups = drawerOpenGroups.includes(index)
      ? drawerOpenGroups.filter((value) => value !== index)
      : [...drawerOpenGroups, index];
  }

  function onNavigate(link) {
    closeGroup();
    drawerOpen = false;
    dispatch('navigate', { link });
  }

  onDestroy(() => clearTimeout(hoverTimer));
</script>

<svelte:window on:pointerdown={onWindowPointerDown} on:keydown={onWindowKeydown} />

<nav bind:this={root} aria-label={label} class="relative flex min-w-0 items-center gap-4 {className}">
  {#if $$slots.logo}
    <div class="flex shrink-0 items-center"><slot name="logo" /></div>
  {/if}

  <ul class="{classes.bar} min-w-0 flex-1 items-center gap-1">
    {#each items as item, index (index)}
      <li
        class={item.columns ? '' : 'relative'}
        on:pointerenter={(event) => onEnter(event, index)}
        on:pointerleave={onLeave}
        on:focusout={(event) => onFocusOut(event, index)}
        on:focusin={(event) => onFocusIn(event, index)}
      >
        {#if isGroup(item)}
          <button
            type="button"
            data-nav-top
            data-nav-index={index}
            aria-expanded={openIndex === index}
            aria-controls={panelId(index)}
            class="inline-flex h-9 items-center gap-1 rounded-ui px-3 text-sm transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] {openIndex ===
              index || holdsCurrent(item)
              ? 'text-ink'
              : 'text-ink-soft'} {holdsCurrent(item) ? 'font-bold' : ''}"
            on:click={() => toggleGroup(index)}
            on:keydown={(event) => onTopKeydown(event, index)}
          >
            <span>{item.label}</span>
            <svg
              class="h-3.5 w-3.5 transition-transform duration-fast {openIndex === index ? 'rotate-180' : ''}"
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
          {#if openIndex === index}
            <!-- svelte-ignore a11y-no-static-element-interactions -->
            <div
              id={panelId(index)}
              data-mega={item.columns ? 'true' : undefined}
              class="absolute top-full z-menu mt-2 rounded-ui border border-line bg-canvas p-2 text-ink shadow-overlay {item.columns
                ? 'inset-x-0 p-4'
                : `w-72 max-w-[calc(100vw-1rem)] ${alignEnd ? 'end-0' : 'start-0'}`}"
              in:pop={{ side: 'bottom' }}
              out:fade
              on:keydown={(event) => onPanelKeydown(event, index)}
            >
              {#if item.columns}
                <div class="flex flex-wrap gap-6">
                  <div class="grid min-w-0 flex-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {#each item.columns as column, c (c)}
                      <div class="min-w-0">
                        {#if column.heading}
                          <p class="mb-2 px-2 text-xs uppercase tracking-widest text-ink-faint">{column.heading}</p>
                        {/if}
                        <ul class="space-y-0.5">
                          {#each column.links || [] as link, l (l)}
                            <li>
                              <a
                                href={link.href}
                                aria-current={isCurrent(link) ? 'page' : undefined}
                                class="block rounded-ui px-2 py-2 transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                                on:click={() => onNavigate(link)}
                              >
                                <span class="block text-sm {isCurrent(link) ? 'font-bold text-ink' : 'text-ink'}"
                                  >{link.label}</span
                                >
                                {#if link.description}
                                  <span class="mt-0.5 block text-xs leading-relaxed text-ink-soft"
                                    >{link.description}</span
                                  >
                                {/if}
                              </a>
                            </li>
                          {/each}
                        </ul>
                      </div>
                    {/each}
                  </div>
                  {#if item.featured && $$slots.featured}
                    <div class="w-full min-w-0 sm:w-64"><slot name="featured" {item} /></div>
                  {/if}
                </div>
              {:else}
                <ul class="space-y-0.5">
                  {#each item.children as link, l (l)}
                    <li>
                      <a
                        href={link.href}
                        aria-current={isCurrent(link) ? 'page' : undefined}
                        class="block rounded-ui px-3 py-2 transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        on:click={() => onNavigate(link)}
                      >
                        <span class="block text-sm {isCurrent(link) ? 'font-bold text-ink' : 'text-ink'}"
                          >{link.label}</span
                        >
                        {#if link.description}
                          <span class="mt-0.5 block text-xs leading-relaxed text-ink-soft">{link.description}</span>
                        {/if}
                      </a>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          {/if}
        {:else}
          <a
            href={item.href}
            data-nav-top
            data-nav-index={index}
            aria-current={isCurrent(item) ? 'page' : undefined}
            class="inline-flex h-9 items-center rounded-ui px-3 text-sm transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] {isCurrent(
              item,
            )
              ? 'font-bold text-ink'
              : 'text-ink-soft'}"
            on:keydown={(event) => onTopKeydown(event, index)}
            on:click={() => onNavigate(item)}>{item.label}</a
          >
        {/if}
      </li>
    {/each}
  </ul>

  <div class="ms-auto flex shrink-0 items-center gap-2">
    {#if $$slots.actions}<slot name="actions" />{/if}
    <button
      type="button"
      aria-expanded={drawerOpen}
      class="{classes.button} inline-flex h-9 items-center gap-2 rounded-ui border border-line-control px-3 text-sm text-ink transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] max-sm:h-11"
      on:click={openDrawer}
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
      <span>{menuLabel}</span>
    </button>
  </div>
</nav>

<Drawer bind:open={drawerOpen} title={drawerTitle} side={drawerSide} {closeLabel} size="sm">
  <nav aria-label={label}>
    <ul class="divide-y divide-line">
      {#each items as item, index (index)}
        <li>
          {#if isGroup(item)}
            <button
              type="button"
              aria-expanded={drawerOpenGroups.includes(index)}
              aria-controls="{panelId(index)}-drawer"
              class="flex w-full items-center justify-between gap-3 py-3 text-start text-sm text-ink max-sm:min-h-11 {holdsCurrent(
                item,
              )
                ? 'font-bold'
                : ''}"
              on:click={() => toggleDrawerGroup(index)}
            >
              <span>{item.label}</span>
              <svg
                class="h-4 w-4 shrink-0 text-ink-soft transition-transform duration-fast {drawerOpenGroups.includes(
                  index,
                )
                  ? 'rotate-180'
                  : ''}"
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
            <div id="{panelId(index)}-drawer" hidden={!drawerOpenGroups.includes(index)}>
              {#each item.columns || [{ heading: '', links: item.children }] as column, c (c)}
                {#if column.heading}
                  <p class="px-3 pb-1 pt-2 text-xs uppercase tracking-widest text-ink-faint">{column.heading}</p>
                {/if}
                <ul class="pb-2">
                  {#each column.links || [] as link, l (l)}
                    <li>
                      <a
                        href={link.href}
                        aria-current={isCurrent(link) ? 'page' : undefined}
                        class="block rounded-ui px-3 py-2 text-sm hover:bg-surface max-sm:min-h-11 {isCurrent(link)
                          ? 'font-bold text-ink'
                          : 'text-ink-soft'}"
                        on:click={() => onNavigate(link)}>{link.label}</a
                      >
                    </li>
                  {/each}
                </ul>
              {/each}
            </div>
          {:else}
            <a
              href={item.href}
              aria-current={isCurrent(item) ? 'page' : undefined}
              class="block py-3 text-sm max-sm:min-h-11 {isCurrent(item) ? 'font-bold text-ink' : 'text-ink'}"
              on:click={() => onNavigate(item)}>{item.label}</a
            >
          {/if}
        </li>
      {/each}
    </ul>
  </nav>
</Drawer>

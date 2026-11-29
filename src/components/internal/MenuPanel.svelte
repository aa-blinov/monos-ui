<script context="module">
  let panelCounter = 0;
</script>

<script>
  /**
   * The list inside a floating menu, shared by ContextMenu. It draws items,
   * separators, group headings, shortcuts and check marks, and opens a nested
   * panel for an item with `items`. It is internal: it is not exported from
   * the package entry and has no stable API.
   *
   * Items: `{ value, label, icon?, shortcut?, checked?, danger?, disabled?, items?, separator?, heading? }`.
   * A submenu reports `enter` when the pointer reaches it, so the parent cancels
   * the close it scheduled while the pointer crossed a sibling on the way.
   */
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { isRtl, logicalKey, placeNextTo, viewportWidth } from '../../floating.js';
  import MenuItem from './MenuItem.svelte';
  import { pop } from '../../motion.js';

  export let items = [];
  export let label = 'Menu';
  export let left = 0;
  export let top = 0;
  export let autofocus = true;
  export let level = 0;
  export let backLabel = '';
  export let id = undefined;
  export let keyLabels = {};
  // A menubar opened with ArrowUp starts on the last row, as a native menu bar does.
  export let focusIndex = 0;

  const dispatch = createEventDispatcher();
  const uid = `ui-menu-panel-${++panelCounter}`;
  let panel;
  let submenuFor = null;
  let submenuPos = { left: 0, top: 0 };
  let submenuFocus = false;
  let hoverTimer = null;
  let measured = false;

  // A phone has no room for a cascade: a submenu takes the parent's place and
  // offers a way back, the way both phone platforms draw it.
  const narrow = () => typeof window !== 'undefined' && window.innerWidth < 640;
  $: drilled = Boolean(submenuFor) && narrow();

  onMount(async () => {
    await tick();
    // The opener only estimated the size; rows are taller under a finger, so the
    // real box is measured once and pulled back inside the window.
    if (panel) {
      // Layout size, not the painted box: the entrance starts slightly scaled down.
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const margin = 8;
      if (top + height > window.innerHeight - margin) top = Math.max(margin, window.innerHeight - margin - height);
      if (left + width > viewportWidth() - margin) left = Math.max(margin, viewportWidth() - margin - width);
    }
    measured = true;
    // The panel is invisible until it is measured, and a browser will not focus
    // inside a hidden box; the class has to be gone first.
    await tick();
    if (autofocus) focusItem(focusIndex);
  });

  // Disabled rows stay reachable by the arrows (they say why they are off) but do nothing.
  function enabled() {
    return [
      ...(panel?.querySelectorAll(':scope > [role^="menuitem"], :scope > [role="group"] > [role^="menuitem"]') || []),
    ];
  }

  // A heading starts a group that runs to the next heading or separator.
  $: sections = (() => {
    const out = [{ heading: '', entries: [] }];
    items.forEach((item, index) => {
      if (item.heading) out.push({ heading: item.heading, entries: [] });
      else if (item.separator && out[out.length - 1].heading) {
        out.push({ heading: '', entries: [{ item, index }] });
      } else out[out.length - 1].entries.push({ item, index });
    });
    return out.filter((section) => section.heading || section.entries.length);
  })();

  onDestroy(() => clearTimeout(hoverTimer));

  function onHover(item, element) {
    clearTimeout(hoverTimer);
    if (item.disabled) return;
    if (item.items) hoverTimer = setTimeout(() => openSubmenu(item, element, false), 120);
    else if (submenuFor) hoverTimer = setTimeout(() => closeSubmenu(false), 200);
  }

  export function focusItem(index) {
    const all = enabled();
    if (!all.length) {
      panel?.focus();
      return;
    }
    all[(index + all.length) % all.length].focus();
  }

  async function openSubmenu(item, element, withFocus) {
    clearTimeout(hoverTimer);
    if (item.disabled) return;
    // The place is worked out before the panel exists, so it never flashes in a corner.
    if (narrow()) {
      submenuPos = { left, top };
    } else {
      const rect = element.getBoundingClientRect();
      const height = Math.min(window.innerHeight - 16, (item.items?.length || 1) * 34 + 10);
      const place = placeNextTo(rect, 224, height, { side: 'right', align: 'start', gap: 2, rtl: isRtl(element) });
      submenuPos = { left: place.left, top: place.top - 5 };
    }
    submenuFocus = withFocus;
    if (submenuFor === item && !withFocus) return;
    submenuFor = null;
    await tick();
    submenuFor = item;
  }

  async function closeSubmenu(returnFocus) {
    const owner = submenuFor;
    submenuFor = null;
    if (!returnFocus || !owner) return;
    await tick();
    const key = String(owner.value ?? owner.label);
    [...(panel?.querySelectorAll('[data-sub]') || [])].find((row) => row.dataset.sub === key)?.focus();
  }

  function choose(item, element) {
    if (item.disabled) return;
    if (item.items) {
      void openSubmenu(item, element, true);
      return;
    }
    dispatch('select', item);
  }

  function onKeydown(event) {
    const all = enabled();
    const index = all.indexOf(document.activeElement);
    const current = all[index];
    const item = current ? items[Number(current.dataset.index)] : null;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(index + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(index < 0 ? -1 : index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusItem(all.length - 1);
    } else if (logicalKey(event) === 'ArrowRight' && item?.items) {
      event.preventDefault();
      void openSubmenu(item, current, true);
    } else if (logicalKey(event) === 'ArrowLeft' && level > 0) {
      event.preventDefault();
      dispatch('back');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      // The menu closes alone; a Modal or Popover under it stays open.
      event.stopPropagation();
      if (level > 0) dispatch('back');
      else dispatch('close');
    } else if (event.key === 'Tab') {
      event.preventDefault();
      dispatch('close');
    } else if (event.key.length === 1 && /\S/.test(event.key)) {
      // Typeahead, as a native menu has: a long menu is faster to cross by letter.
      const key = event.key.toLowerCase();
      const start = index + 1;
      for (let step = 0; step < all.length; step += 1) {
        const candidate = all[(start + step) % all.length];
        if (candidate.textContent.trim().toLowerCase().startsWith(key)) {
          candidate.focus();
          break;
        }
      }
    }
  }
</script>

<div
  bind:this={panel}
  in:pop={{ side: level === 0 ? 'point' : backLabel ? 'point' : 'right' }}
  out:pop={{ side: level === 0 ? 'point' : backLabel ? 'point' : 'right' }}
  {id}
  role="menu"
  aria-label={label}
  tabindex="-1"
  on:pointerenter={() => dispatch('enter')}
  aria-hidden={drilled ? 'true' : undefined}
  class="fixed z-menu max-h-[calc(100dvh-1rem)] w-56 overflow-y-auto rounded-ui border border-line bg-canvas p-1 text-ink shadow-overlay outline-none {drilled ||
  !measured
    ? 'invisible'
    : ''}"
  style="left: {left}px; top: {top}px"
  on:keydown={onKeydown}
  on:contextmenu|preventDefault
>
  {#if backLabel}
    <button
      type="button"
      role="menuitem"
      tabindex="-1"
      class="mb-1 flex min-h-8 w-full items-center gap-2.5 rounded-ui border-b border-line px-3 text-start text-xs uppercase tracking-widest text-ink-faint outline-none hover:text-ink focus:bg-surface focus:text-ink max-sm:min-h-11 touch:min-h-11"
      on:click={() => dispatch('back')}
    >
      <svg class="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m15 6-6 6 6 6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {backLabel}
    </button>
  {/if}
  {#each sections as section, at (at)}
    {#if section.heading}
      <!-- Rows under a heading are a named group, so a screen reader says which group a row is in. -->
      <div role="group" aria-labelledby="{uid}-heading-{at}">
        <p id="{uid}-heading-{at}" class="px-3 pb-1 pt-2 text-whisper uppercase tracking-widest text-ink-faint">
          {section.heading}
        </p>
        {#each section.entries as entry (entry.index)}
          {#if entry.item.separator}
            <div class="my-1 h-px bg-line" role="separator"></div>
          {:else}
            <MenuItem
              {keyLabels}
              item={entry.item}
              index={entry.index}
              expanded={submenuFor === entry.item}
              controls="{uid}-submenu"
              on:choose={(event) => choose(event.detail.item, event.detail.element)}
              on:hover={(event) => onHover(event.detail.item, event.detail.element)}
            />
          {/if}
        {/each}
      </div>
    {:else}
      {#each section.entries as entry (entry.index)}
        {#if entry.item.separator}
          <div class="my-1 h-px bg-line" role="separator"></div>
        {:else}
          <MenuItem
            {keyLabels}
            item={entry.item}
            index={entry.index}
            expanded={submenuFor === entry.item}
            controls="{uid}-submenu"
            on:choose={(event) => choose(event.detail.item, event.detail.element)}
            on:hover={(event) => onHover(event.detail.item, event.detail.element)}
          />
        {/if}
      {/each}
    {/if}
  {/each}
</div>

{#if submenuFor}
  <svelte:self
    id="{uid}-submenu"
    items={submenuFor.items}
    {keyLabels}
    label={submenuFor.label}
    left={submenuPos.left}
    top={submenuPos.top}
    autofocus={submenuFocus || narrow()}
    level={level + 1}
    backLabel={narrow() ? submenuFor.label : ''}
    on:select
    on:close
    on:back={() => closeSubmenu(true)}
    on:enter={() => clearTimeout(hoverTimer)}
  />
{/if}

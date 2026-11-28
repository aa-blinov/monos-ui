<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * An application menu bar: File, Edit, View. The bar is one tab stop; the
   * arrows walk its menus, and once a menu is open the arrows and the pointer
   * carry the open state from one menu to the next, the way a desktop bar does.
   *
   * Menus: `[{ label, items, disabled? }]`, where `items` are the rows a
   * ContextMenu takes (`value`, `label`, `shortcut`, `checked`, `items`, `heading`,
   * `separator`...). `shortcut` only draws the keys; running them is the host's
   * business, for instance through `createShortcuts`.
   *
   * `focusKey` moves focus to the bar from anywhere: 'f10' by default, 'alt'
   * for a lone Alt press, '' to leave the keys to the host. `select` carries the item.
   *
   * Below 640px the bar folds into one button that opens every menu as one list
   * under headings, since a row of small words does not fit a thumb.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { isRtl, logicalKey, placeNextTo, portal } from '../floating.js';
  import { shortcutMatcher } from '../shortcuts.js';
  import MenuPanel from './internal/MenuPanel.svelte';

  export let menus = [];
  export let label = 'Application menu';
  export let menuLabel = 'Menu';
  export let keyLabels = {};
  export let focusKey = 'f10';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = `ui-menubar-${++counter}`;
  let bar;
  let phoneButton;
  let layer;
  let panel;
  let triggers = [];
  let active = 0;
  // A menu index, 'phone' for the folded list, or null.
  let openIndex = null;
  let focusIndex = 0;
  let autofocus = true;
  let position = { left: 0, top: 0 };
  let altAlone = false;

  $: matchesFocusKey = focusKey && focusKey !== 'alt' ? shortcutMatcher(focusKey) : () => false;
  $: if (active >= menus.length) active = Math.max(0, menus.length - 1);

  // Separators only split a menu into parts; on the phone the headings already do.
  $: phoneItems = menus.flatMap((menu) => [
    { heading: menu.label },
    ...(menu.items || []).filter((item) => !item.separator),
  ]);

  $: openItems = openIndex === 'phone' ? phoneItems : openIndex === null ? [] : menus[openIndex]?.items || [];
  $: openLabel = openIndex === 'phone' ? menuLabel : openIndex === null ? '' : menus[openIndex]?.label;

  function estimate(items) {
    const rows = items.filter((item) => !item.separator).length;
    const lines = items.filter((item) => item.separator).length;
    return rows * 34 + lines * 9 + 10;
  }

  function anchorFor(index) {
    return index === 'phone' ? phoneButton : triggers[index];
  }

  /** `at` is 'first', 'last' or 'none' (the pointer moved the menu; focus stays on the bar). */
  async function openMenu(index, at = 'first') {
    if (index !== 'phone' && (!menus[index] || menus[index].disabled)) return;
    const anchor = anchorFor(index);
    if (!anchor) return;
    // The pointer opened this menu and left focus on the bar; the keys now walk into it.
    if (openIndex === index && at !== 'none') {
      panel?.focusItem(at === 'last' ? -1 : 0);
      return;
    }
    const items = index === 'phone' ? phoneItems : menus[index].items || [];
    const height = Math.min(window.innerHeight - 16, estimate(items));
    const place = placeNextTo(anchor.getBoundingClientRect(), 224, height, {
      side: 'bottom',
      align: 'start',
      gap: 4,
      rtl: isRtl(anchor),
    });
    position = { left: place.left, top: place.top };
    autofocus = at !== 'none';
    focusIndex = at === 'last' ? -1 : 0;
    if (index !== 'phone') active = index;
    openIndex = index;
    if (at === 'none') {
      await tick();
      anchor.focus();
    }
  }

  function close(returnFocus = true) {
    if (openIndex === null) return;
    const anchor = anchorFor(openIndex);
    openIndex = null;
    if (returnFocus) anchor?.focus();
  }

  function enabledIndex(from, step) {
    for (let move = 0; move < menus.length; move += 1) {
      const index = (from + step * move + menus.length * 2) % menus.length;
      if (!menus[index]?.disabled) return index;
    }
    return from;
  }

  function moveTo(index) {
    active = index;
    triggers[index]?.focus();
  }

  function step(direction) {
    const next = enabledIndex(active + direction, direction);
    if (openIndex !== null && openIndex !== 'phone') void openMenu(next, 'first');
    else moveTo(next);
  }

  function onTriggerKeydown(event, index) {
    const key = logicalKey(event);
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      event.preventDefault();
      active = index;
      step(key === 'ArrowRight' ? 1 : -1);
    } else if (key === 'ArrowDown' || key === 'Enter' || key === ' ') {
      event.preventDefault();
      void openMenu(index, 'first');
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      void openMenu(index, 'last');
    } else if (key === 'Home' || key === 'End') {
      event.preventDefault();
      close(false);
      moveTo(key === 'Home' ? enabledIndex(0, 1) : enabledIndex(menus.length - 1, -1));
    } else if (key === 'Escape' && openIndex !== null) {
      event.preventDefault();
      close();
    } else if (key.length === 1 && /\S/.test(key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typeahead, as a native bar has: the first letter reaches a menu without walking to it.
      const wanted = key.toLowerCase();
      for (let move = 1; move <= menus.length; move += 1) {
        const candidate = (index + move) % menus.length;
        if (String(menus[candidate].label).toLowerCase().startsWith(wanted) && !menus[candidate].disabled) {
          event.preventDefault();
          moveTo(candidate);
          break;
        }
      }
    }
  }

  function onTriggerClick(index) {
    if (openIndex === index) close();
    else void openMenu(index, 'first');
  }

  function onTriggerHover(event, index) {
    if (event.pointerType !== 'mouse' || openIndex === null || openIndex === 'phone' || openIndex === index) return;
    void openMenu(index, 'none');
  }

  // MenuPanel keeps the arrows it uses (into and out of a submenu); the rest
  // reach the bar, which turns them into the neighbouring menu.
  function onLayerKeydown(event) {
    if (event.defaultPrevented || openIndex === null || openIndex === 'phone') return;
    if (logicalKey(event) !== 'ArrowRight' && logicalKey(event) !== 'ArrowLeft') return;
    event.preventDefault();
    step(logicalKey(event) === 'ArrowRight' ? 1 : -1);
  }

  function onSelect(event) {
    dispatch('select', event.detail);
    close();
  }

  function onWindowPointerDown(event) {
    if (openIndex === null) return;
    if (layer?.contains(event.target)) return;
    // A trigger answers its own click; closing here first would reopen the menu.
    if (bar?.contains(event.target) || phoneButton?.contains(event.target)) return;
    close(false);
  }

  function onWindowScroll(event) {
    if (openIndex !== null && !layer?.contains(event.target)) close(false);
  }

  function onWindowKeydown(event) {
    if (focusKey === 'alt') {
      altAlone = event.key === 'Alt' && !event.repeat;
      return;
    }
    if (!focusKey || !matchesFocusKey(event)) return;
    event.preventDefault();
    focusBar();
  }

  function onWindowKeyup(event) {
    if (focusKey !== 'alt' || event.key !== 'Alt' || !altAlone) return;
    altAlone = false;
    focusBar();
  }

  function focusBar() {
    // The folded bar is the only one a person can see on a phone.
    if (phoneButton && phoneButton.offsetParent !== null) phoneButton.focus();
    else triggers[active]?.focus();
  }
</script>

<svelte:window
  on:pointerdown|capture={onWindowPointerDown}
  on:resize={() => close(false)}
  on:scroll|capture={onWindowScroll}
  on:keydown={onWindowKeydown}
  on:keyup={onWindowKeyup}
/>

<div class="flex items-center {className}">
  <div bind:this={bar} role="menubar" aria-label={label} class="flex items-center gap-0.5 max-sm:hidden">
    {#each menus as menu, index}
      <button
        bind:this={triggers[index]}
        type="button"
        role="menuitem"
        id="{uid}-trigger-{index}"
        aria-haspopup="menu"
        aria-expanded={openIndex === index ? 'true' : 'false'}
        aria-controls={openIndex === index ? `${uid}-menu` : undefined}
        aria-disabled={menu.disabled ? 'true' : undefined}
        tabindex={index === active ? 0 : -1}
        class="inline-flex h-8 items-center rounded-ui px-2.5 text-sm transition-colors duration-fast touch:h-11 touch:px-3.5 {openIndex ===
        index
          ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
          : 'text-ink-soft hover:bg-surface hover:text-ink'} {menu.disabled ? 'cursor-not-allowed opacity-30' : ''}"
        on:click={() => onTriggerClick(index)}
        on:keydown={(event) => onTriggerKeydown(event, index)}
        on:focus={() => (active = index)}
        on:pointerenter={(event) => onTriggerHover(event, index)}
      >
        {menu.label}
      </button>
    {/each}
  </div>

  <button
    bind:this={phoneButton}
    type="button"
    aria-haspopup="menu"
    aria-expanded={openIndex === 'phone' ? 'true' : 'false'}
    aria-controls={openIndex === 'phone' ? `${uid}-menu` : undefined}
    class="inline-flex h-11 items-center gap-2 rounded-ui px-3 text-sm transition-colors duration-fast sm:hidden {openIndex ===
    'phone'
      ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
      : 'text-ink-soft hover:bg-surface hover:text-ink'}"
    on:click={() => (openIndex === 'phone' ? close() : openMenu('phone', 'first'))}
    on:keydown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        void openMenu('phone', event.key === 'ArrowUp' ? 'last' : 'first');
      }
    }}
  >
    <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    </svg>
    {menuLabel}
  </button>
</div>

{#if openIndex !== null}
  <!-- Keys reach this layer from the menu inside it; the layer only listens. -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div use:portal bind:this={layer} on:keydown={onLayerKeydown}>
    {#key openIndex}
      <MenuPanel
        bind:this={panel}
        id="{uid}-menu"
        items={openItems}
        label={openLabel}
        {keyLabels}
        {autofocus}
        {focusIndex}
        left={position.left}
        top={position.top}
        on:select={onSelect}
        on:close={() => close()}
      />
    {/key}
  </div>
{/if}

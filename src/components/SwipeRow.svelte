<script>
  /**
   * A row with actions behind it, the way a phone list hides Archive and
   * Delete: drag the row towards the end to uncover `startActions`, towards
   * the start to uncover `endActions`. The sides follow the reading direction.
   * The row snaps open or shut on release, and with `fullSwipe` a long drag
   * runs the side's first action, which sits at the outer edge.
   *
   * A drag only counts once it is clearly sideways, so the list still scrolls
   * under a vertical finger; a mouse or a pen drags too. A swipe is never the
   * only way in: every action is also in the "More actions" menu at the end of
   * the row, always shown with a mouse and shown on focus on a touch screen.
   * Escape or a press elsewhere closes an open row.
   *
   * Actions are `{ value, label, tone?, icon? }`; `action` is dispatched with
   * `{ value, side }`, from a swipe, a button behind the row or the menu.
   * `open` (bindable) is null, `start` or `end`. The default slot is the row,
   * a ListRow for instance; `surfaceClass` paints the row so it hides the
   * actions until it moves.
   *
   * tone: neutral | accent | danger
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { isRtl } from '../floating.js';
  import Menu from './Menu.svelte';

  export let startActions = [];
  export let endActions = [];
  export let open = null;
  export let fullSwipe = true;
  export let actionWidth = 76;
  export let moreLabel = 'More actions';
  export let disabled = false;
  export let surfaceClass = 'bg-canvas';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const tones = {
    neutral: 'bg-surface-2 text-ink',
    accent: 'bg-accent-text text-canvas',
    danger: 'bg-danger-text text-canvas',
  };

  let root;
  let foreground;
  let offset = 0;
  let drag = null;
  let dragging = false;
  let swallowClick = false;
  let menuOpen = false;

  $: startExtent = startActions.length * actionWidth;
  $: endExtent = endActions.length * actionWidth;
  // `offset` is logical: positive moves the row towards the inline end.
  $: if (!dragging) offset = open === 'start' ? startExtent : open === 'end' ? -endExtent : 0;
  // Read again whenever the row moves: a page can switch direction at any time.
  let rtl = false;
  $: if (root && (offset || open)) rtl = isRtl(root);
  $: shift = rtl ? -offset : offset;
  $: menuItems = [
    ...startActions.map((action) => ({ ...action, value: `start:${action.value}`, danger: action.tone === 'danger' })),
    ...endActions.map((action) => ({ ...action, value: `end:${action.value}`, danger: action.tone === 'danger' })),
  ];

  // Past the uncovered actions the row follows the finger less and less, so it
  // shows there is an edge; with `fullSwipe` the room runs to the row's width.
  function resist(value) {
    const width = root?.offsetWidth || 320;
    const actions = value > 0 ? startActions : endActions;
    if (!actions.length) return 0;
    const extent = actions.length * actionWidth;
    const limit = fullSwipe ? width : extent;
    const size = Math.abs(value);
    const eased = size <= extent ? size : Math.min(limit, extent + (size - extent) * (fullSwipe ? 0.85 : 0.25));
    return Math.sign(value) * eased;
  }

  function onPointerDown(event) {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    rtl = isRtl(root);
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId, base: offset, axis: null };
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      // A mostly vertical move is a scroll: the row lets it go.
      drag.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      if (drag.axis === 'y') {
        drag = null;
        return;
      }
      dragging = true;
      foreground?.setPointerCapture?.(event.pointerId);
    }
    offset = resist(drag.base + (rtl ? -dx : dx));
  }

  function onPointerUp(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const wasDragging = dragging;
    drag = null;
    dragging = false;
    if (!wasDragging) return;
    swallowClick = true;
    setTimeout(() => (swallowClick = false));
    const width = root?.offsetWidth || 320;
    const side = offset > 0 ? 'start' : offset < 0 ? 'end' : null;
    const actions = side === 'start' ? startActions : endActions;
    const extent = side === 'start' ? startExtent : endExtent;
    if (side && fullSwipe && actions.length && Math.abs(offset) >= width * 0.6) {
      setOpen(null);
      run(actions[0], side);
    } else if (side && actions.length && Math.abs(offset) >= extent / 2) {
      setOpen(side);
    } else {
      setOpen(null);
    }
    offset = open === 'start' ? startExtent : open === 'end' ? -endExtent : 0;
  }

  function onPointerCancel() {
    drag = null;
    if (dragging) {
      dragging = false;
      offset = open === 'start' ? startExtent : open === 'end' ? -endExtent : 0;
    }
  }

  // A press on an open row closes it instead of opening the row's own target.
  function onClickCapture(event) {
    if (swallowClick || open) {
      event.preventDefault();
      event.stopPropagation();
      if (!swallowClick) setOpen(null);
    }
  }

  function setOpen(side) {
    if (open === side) return;
    open = side;
    dispatch(side ? 'open' : 'close', side ? { side } : undefined);
  }

  function run(action, side) {
    dispatch('action', { value: action.value, side });
  }

  async function choose(action, side) {
    setOpen(null);
    run(action, side);
    await tick();
    foreground?.querySelector('a[href], button, [tabindex="0"]')?.focus();
  }

  function onMenuSelect(event) {
    const [side, ...rest] = String(event.detail.value).split(':');
    const value = rest.join(':');
    const actions = side === 'start' ? startActions : endActions;
    const action = actions.find((item) => String(item.value) === value);
    if (action) run(action, side);
  }

  function onWindowPointerDown(event) {
    if (open && root && !root.contains(event.target)) setOpen(null);
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(null);
      foreground?.querySelector('a[href], button, [tabindex="0"]')?.focus();
    }
  }
</script>

<svelte:window on:pointerdown={onWindowPointerDown} />

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  bind:this={root}
  class="ui-swipe-row relative {menuOpen ? 'z-[1]' : ''} {className}"
  data-open={open || undefined}
  on:keydown={onKeydown}
>
  {#each [['start', startActions, startExtent], ['end', endActions, endExtent]] as [side, actions, extent] (side)}
    {#if actions.length}
      <div
        class="absolute inset-y-0 flex {side === 'start' ? 'start-0' : 'end-0 flex-row-reverse'}"
        style="width: {Math.max(extent, side === 'start' ? Math.max(0, offset) : Math.max(0, -offset))}px"
        aria-hidden={open === side ? undefined : 'true'}
      >
        {#each actions as action, index (action.value)}
          <button
            type="button"
            tabindex={open === side ? 0 : -1}
            class="flex min-w-0 flex-col items-center justify-center gap-1 px-2 text-xs font-bold outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--ui-focus)] {tones[
              action.tone
            ] || tones.neutral} {index === 0 ? 'flex-1' : 'shrink-0'}"
            style={index === 0 ? `min-width: ${actionWidth}px` : `width: ${actionWidth}px`}
            on:click={() => choose(action, side)}
          >
            {#if action.icon}
              <svelte:component this={action.icon} size={18} strokeWidth="1.7" aria-hidden="true" />
            {/if}
            <span class="max-w-full truncate" dir="auto">{action.label}</span>
          </button>
        {/each}
      </div>
    {/if}
  {/each}

  <!-- The click handler only swallows a click that ended a drag; the row's own
       control keeps its keyboard behaviour. -->
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    bind:this={foreground}
    class="relative flex items-center {surfaceClass} {dragging ? 'select-none' : 'ui-swipe-settle'}"
    style="touch-action: pan-y;{offset ? ` transform: translateX(${shift}px);` : ''}"
    on:pointerdown={onPointerDown}
    on:pointermove={onPointerMove}
    on:pointerup={onPointerUp}
    on:pointercancel={onPointerCancel}
    on:click|capture={onClickCapture}
  >
    <div class="min-w-0 flex-1">
      <slot />
    </div>
    {#if menuItems.length}
      <!-- Shown with a mouse; on a touch screen it is there for the keyboard and
           a screen reader, and appears when it takes focus. -->
      <div class="ui-swipe-more shrink-0 pe-2">
        <Menu items={menuItems} label={moreLabel} align="end" bind:open={menuOpen} on:select={onMenuSelect}>
          <svelte:fragment slot="trigger" let:toggle let:triggerProps>
            <button
              type="button"
              aria-label={moreLabel}
              {...triggerProps}
              disabled={disabled || undefined}
              class="inline-flex h-8 w-8 items-center justify-center rounded-ui text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11"
              on:click={() => {
                setOpen(null);
                toggle();
              }}
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" />
              </svg>
            </button>
          </svelte:fragment>
        </Menu>
      </div>
    {/if}
  </div>
</div>

<style>
  /* The row is clipped sideways only, so the menu can still open below it. */
  .ui-swipe-row {
    overflow-x: clip;
  }
  /* The row settles on the kit's curve; reduced motion makes it a jump. */
  .ui-swipe-settle {
    transition: transform var(--ui-duration-base) var(--ui-ease-out);
  }
  @media (pointer: coarse) {
    .ui-swipe-more:not(:focus-within) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  }
</style>

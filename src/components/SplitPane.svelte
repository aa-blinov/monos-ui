<script context="module">
  let splitCounter = 0;
</script>

<script>
  /**
   * Two panes and a handle between them. `size` is the first pane's share in
   * percent and is bindable, so a host can keep it between visits. The handle is
   * a focusable WAI-ARIA window splitter: arrows move it by `step`, Shift moves it
   * ten times as far, Home goes to `min` (or collapses the first pane when
   * `collapsible`), End goes to `max`, Enter collapses the first pane and brings
   * it back. A double click returns the handle to `defaultSize`.
   *
   *   <SplitPane bind:size label="Sidebar">
   *     <nav slot="start">…</nav>
   *     <main slot="end">…</main>
   *   </SplitPane>
   *
   * orientation: horizontal (side by side) | vertical (stacked)
   *
   * `stackBelow` (px) turns a side-by-side split into a stacked one while the
   * container is narrower than that, so a sidebar and an editor still fit a
   * phone. The handle grows under a finger and takes the drag without
   * scrolling the page.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import { isRtl, logicalKey } from '../floating.js';

  export let size = 30;
  export let defaultSize = size;
  export let min = 10;
  export let max = 90;
  export let step = 2;
  export let orientation = 'horizontal';
  export let collapsible = false;
  export let label = 'Resize';
  export let disabled = false;
  export let stackBelow = 0;
  /** Read-only: true while `stackBelow` has stacked the panes. Bind to it to adjust the content. */
  export let stacked = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let container;
  let dragging = false;
  let restore = size;
  let width = Infinity;
  let observer;
  // The splitter names the pane it sizes (WAI-ARIA window splitter).
  const paneId = `ui-split-${++splitCounter}`;

  $: stacked = stackBelow > 0 && width < stackBelow;
  $: horizontal = orientation !== 'vertical' && !stacked;

  // Observed from the start, so a `stackBelow` set later still stacks the panes.
  onMount(() => {
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(([entry]) => (width = entry.contentRect.width));
    observer.observe(container);
  });

  onDestroy(() => observer?.disconnect());
  $: collapsed = collapsible && size === 0;

  function clamp(value) {
    return Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;
  }

  function set(value, final = false) {
    const next = collapsible && value < min / 2 ? 0 : clamp(value);
    if (next === size && !final) return;
    // A drag that folds the pane remembers where it was, as Enter does.
    if (next === 0 && size > 0) restore = size;
    size = next;
    dispatch(final ? 'change' : 'resize', size);
  }

  function fromPointer(event) {
    const rect = container.getBoundingClientRect();
    // In right-to-left text the first pane is on the right, so it grows leftwards.
    const offset = horizontal
      ? isRtl(container)
        ? rect.right - event.clientX
        : event.clientX - rect.left
      : event.clientY - rect.top;
    const total = horizontal ? rect.width : rect.height;
    return total ? (offset / total) * 100 : size;
  }

  function onPointerDown(event) {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    dragging = true;
  }

  function onPointerMove(event) {
    if (dragging) set(fromPointer(event));
  }

  function onPointerUp(event) {
    if (!dragging) return;
    dragging = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    dispatch('change', size);
  }

  function toggleCollapse() {
    if (!collapsible) return;
    if (collapsed) {
      size = clamp(restore || defaultSize);
    } else {
      restore = size;
      size = 0;
    }
    dispatch('change', size);
  }

  function onKeydown(event) {
    if (disabled) return;
    const amount = event.shiftKey ? step * 10 : step;
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    let next = null;
    if (logicalKey(event) === back) next = (collapsed ? 0 : size) - amount;
    else if (logicalKey(event) === forward) next = collapsed ? min : size + amount;
    else if (event.key === 'Home') next = collapsible ? 0 : min;
    else if (event.key === 'End') next = max;
    else if (event.key === 'Enter') {
      event.preventDefault();
      toggleCollapse();
      return;
    } else return;
    event.preventDefault();
    if (collapsible && next <= 0) {
      if (!collapsed) restore = size;
      size = 0;
      dispatch('change', size);
    } else set(next, true);
  }
</script>

<div
  bind:this={container}
  class="relative flex min-h-0 min-w-0 overflow-hidden {horizontal ? 'flex-row' : 'flex-col'} {dragging
    ? horizontal
      ? 'cursor-col-resize select-none'
      : 'cursor-row-resize select-none'
    : ''} {className}"
>
  <div
    id={paneId}
    class="min-h-0 min-w-0 shrink-0 overflow-auto {collapsed ? 'invisible' : ''}"
    style="{horizontal ? 'width' : 'height'}: {size}%"
  >
    <slot name="start" />
  </div>

  <!-- A focusable separator is the WAI-ARIA window splitter; it is the control. -->
  <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
  <div
    role="separator"
    tabindex={disabled ? -1 : 0}
    aria-label={label}
    aria-orientation={horizontal ? 'vertical' : 'horizontal'}
    aria-controls={paneId}
    aria-valuenow={size}
    aria-valuemin={collapsible ? 0 : min}
    aria-valuemax={max}
    class="group relative z-[1] flex shrink-0 items-center justify-center outline-none {horizontal
      ? '-mx-1 w-2 cursor-col-resize touch:-mx-3 touch:w-6'
      : '-my-1 h-2 cursor-row-resize touch:-my-3 touch:h-6'} touch-none {disabled ? 'pointer-events-none' : ''}"
    on:pointerdown={onPointerDown}
    on:pointermove={onPointerMove}
    on:pointerup={onPointerUp}
    on:pointercancel={onPointerUp}
    on:keydown={onKeydown}
    on:dblclick={() => {
      size = clamp(defaultSize);
      dispatch('change', size);
    }}
  >
    <span
      class="pointer-events-none transition-colors duration-fast {horizontal ? 'h-full w-px' : 'h-px w-full'} {dragging
        ? 'bg-ink-soft'
        : 'bg-line group-hover:bg-line-strong group-focus-visible:bg-ink-soft'} forced-colors:bg-[CanvasText]"
      aria-hidden="true"
    ></span>
    <span
      class="pointer-events-none absolute rounded-ui border bg-canvas transition-[opacity,border-color] duration-fast {horizontal
        ? 'h-6 w-1.5 touch:h-8 touch:w-2'
        : 'h-1.5 w-6 touch:h-2 touch:w-8'} {dragging
        ? 'border-ink-soft opacity-100'
        : 'border-line opacity-0 touch:opacity-100 group-hover:opacity-100 group-focus-visible:border-ink-soft group-focus-visible:opacity-100'}"
      aria-hidden="true"
    ></span>
  </div>

  <div class="min-h-0 min-w-0 flex-1 overflow-auto">
    <slot name="end" />
  </div>
</div>

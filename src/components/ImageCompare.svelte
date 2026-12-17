<script>
  /**
   * A before/after image comparison slider with pointer drag and keyboard
   * arrow support.
   */
  export let beforeSrc = '';
  export let afterSrc = '';
  export let beforeAlt = 'Before';
  export let afterAlt = 'After';
  export let value = 50;
  export let label = 'Compare images';

  let className = '';
  export { className as class };

  let box;
  let dragging = false;

  function clamp(v) {
    return Math.max(0, Math.min(100, v));
  }

  function setFromClientX(clientX) {
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (!rect.width) return;
    value = Math.round(clamp(((clientX - rect.left) / rect.width) * 100));
  }

  function onPointerDown(event) {
    dragging = true;
    box?.setPointerCapture?.(event.pointerId);
    setFromClientX(event.clientX);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    setFromClientX(event.clientX);
  }

  function onPointerUp() {
    dragging = false;
  }

  function onKeydown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      value = clamp(value - 5);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      value = clamp(value + 5);
    } else if (event.key === 'Home') {
      event.preventDefault();
      value = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      value = 100;
    }
  }
</script>

<!-- The inner role="slider" handles keyboard interaction; the outer surface tracks pointer drags. -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  bind:this={box}
  dir="ltr"
  class="relative aspect-[16/9] w-full select-none overflow-hidden rounded-ui border border-line bg-surface {className}"
  on:pointerdown={onPointerDown}
  on:pointermove={onPointerMove}
  on:pointerup={onPointerUp}
  on:pointercancel={onPointerUp}
>
  <img src={afterSrc} alt={afterAlt} draggable="false" class="block h-full w-full object-cover" />
  <div class="pointer-events-none absolute inset-0 overflow-hidden" style="clip-path: inset(0 {100 - value}% 0 0);">
    <img src={beforeSrc} alt={beforeAlt} draggable="false" class="block h-full w-full object-cover" />
  </div>
  <div
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={value}
    on:keydown={onKeydown}
    class="absolute inset-y-0 z-10 flex w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center outline-none"
    style="left: {value}%;"
  >
    <span class="h-full w-0.5 bg-canvas shadow-lift" aria-hidden="true"></span>
    <span
      class="absolute flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-canvas text-xs font-bold text-ink shadow-lift"
      aria-hidden="true">&lt;&gt;</span
    >
  </div>
</div>

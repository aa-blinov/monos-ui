<script>
  /**
   * A pointer and touch signature pad drawn on a canvas. Dispatches `change`
   * with a PNG data URL when a stroke ends, or an empty string on clear.
   */
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';

  export let label = 'Signature';
  export let clearLabel = 'Clear';
  export let height = 160;
  export let disabled = false;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let canvas;
  let drawing = false;
  let hasInk = false;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event) {
    if (disabled || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width = canvas.clientWidth || 320;
      canvas.height = canvas.clientHeight || height;
    }
    const { x, y } = point(event);
    ctx.strokeStyle = getComputedStyle(canvas).color || 'currentColor';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawing = true;
    hasInk = true;
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!drawing || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = point(event);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function onPointerUp() {
    if (!drawing || !canvas) return;
    drawing = false;
    try {
      dispatch('change', canvas.toDataURL('image/png'));
    } catch {
      dispatch('change', '');
    }
  }

  export function clear() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    hasInk = false;
    dispatch('change', '');
  }
</script>

<div class="min-w-0 {className}">
  {#if label}
    <div class="mb-1.5 flex items-center justify-between gap-2">
      <span class="text-xs uppercase tracking-widest text-ink-soft">{label}</span>
      <Button variant="quiet" size="sm" disabled={disabled || !hasInk} on:click={clear}>{clearLabel}</Button>
    </div>
  {/if}
  <div
    class="overflow-hidden rounded-ui border border-line-control bg-surface {disabled ? 'opacity-50' : ''}"
    style="height: {height}px;"
  >
    <canvas
      bind:this={canvas}
      aria-label={label}
      class="block h-full w-full touch-none text-ink {disabled ? 'cursor-not-allowed' : 'cursor-crosshair'}"
      on:pointerdown={onPointerDown}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
    ></canvas>
  </div>
</div>

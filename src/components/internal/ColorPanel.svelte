<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * The kit's own colour picker, drawn instead of the browser's dialog so it
   * wears the theme. A saturation/brightness square, a hue strip, a hex field
   * and, where the browser has one, an eyedropper. Internal: ColorPicker opens
   * it in a Popover.
   *
   * The square holds two real range inputs, saturation and brightness, and the
   * strip one for hue, all visually hidden over the drawing (as React Aria's
   * ColorArea does): a touch screen reader adjusts each axis on its own, and a
   * keyboard moves the square with all four arrows (Shift for 10%). `input`
   * fires while a colour is being found, `change` once it is chosen.
   *
   * The gradients and thumb fills are the colour model itself (`black`, `white`,
   * `hsl()`), the one place in the kit where a literal colour is the content;
   * they keep their colours in high contrast, as a native colour input does.
   */
  import { createEventDispatcher, onMount } from 'svelte';
  import { hexToHsv, hsvToHex } from '../../color.js';

  export let value = '';
  export let saturationLabel = 'Saturation';
  export let brightnessLabel = 'Brightness';
  export let hueLabel = 'Hue';
  export let hexLabel = 'Hex';
  export let eyedropperLabel = 'Pick a colour from the screen';
  export let areaValueText = (saturation, brightness, hex) =>
    `saturation ${saturation}%, brightness ${brightness}%, ${hex}`;

  const dispatch = createEventDispatcher();
  const uid = `ui-color-panel-${++counter}`;

  // A first open with no colour yet needs somewhere for the thumbs to sit; a
  // mid blue is a starting point for the picker, not a colour of the interface.
  let hsv = hexToHsv(value) || { h: 210, s: 0.45, v: 0.75 };
  let hex = hsvToHex(hsv);
  let draft = hex;
  let area;
  let strip;
  let dragging = null;
  let areaFocused = false;
  let stripFocused = false;
  let canEyedrop = false;

  // A colour set from outside moves the controls, unless it is the one they just made.
  $: if (value && value.toLowerCase() !== hex.toLowerCase()) {
    const next = hexToHsv(value);
    if (next) {
      hsv = next.s === 0 ? { ...next, h: hsv.h } : next;
      hex = hsvToHex(hsv);
      draft = hex;
    }
  }

  onMount(() => {
    canEyedrop = typeof window !== 'undefined' && 'EyeDropper' in window;
  });

  function update(next, commit) {
    hsv = { h: (next.h + 360) % 360, s: Math.min(1, Math.max(0, next.s)), v: Math.min(1, Math.max(0, next.v)) };
    hex = hsvToHex(hsv);
    draft = hex;
    value = hex;
    dispatch(commit ? 'change' : 'input', hex);
  }

  function fromArea(event) {
    const rect = area.getBoundingClientRect();
    update(
      { ...hsv, s: (event.clientX - rect.left) / rect.width, v: 1 - (event.clientY - rect.top) / rect.height },
      false,
    );
  }

  function fromStrip(event) {
    const rect = strip.getBoundingClientRect();
    update({ ...hsv, h: Math.min(359.9, Math.max(0, ((event.clientX - rect.left) / rect.width) * 360)) }, false);
  }

  function press(event, which) {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.querySelector('input')?.focus();
    dragging = which;
    if (which === 'area') fromArea(event);
    else fromStrip(event);
  }

  function move(event) {
    if (dragging === 'area') fromArea(event);
    else if (dragging === 'strip') fromStrip(event);
  }

  function release() {
    if (!dragging) return;
    dragging = null;
    dispatch('change', hex);
  }

  // Both hidden inputs answer all four arrows, so the square moves in two
  // dimensions from either; Page keys move brightness by 10%.
  function onAreaKey(event) {
    const step = event.shiftKey ? 0.1 : 0.01;
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      update({ ...hsv, v: hsv.v + (event.key === 'PageUp' ? 0.1 : -0.1) }, true);
      return;
    }
    const keys = {
      ArrowLeft: { s: hsv.s - step },
      ArrowRight: { s: hsv.s + step },
      ArrowUp: { v: hsv.v + step },
      ArrowDown: { v: hsv.v - step },
      Home: { s: 0 },
      End: { s: 1 },
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    update({ ...hsv, ...keys[event.key] }, true);
  }

  function onStripKey(event) {
    const step = event.shiftKey ? 10 : 1;
    const keys = {
      ArrowLeft: hsv.h - step,
      ArrowDown: hsv.h - step,
      ArrowRight: hsv.h + step,
      ArrowUp: hsv.h + step,
      Home: 0,
      End: 359,
    };
    if (keys[event.key] === undefined) return;
    event.preventDefault();
    update({ ...hsv, h: Math.min(359, Math.max(0, keys[event.key])) }, true);
  }

  function commitDraft() {
    const next = hexToHsv(draft);
    if (next) update(next.s === 0 ? { ...next, h: hsv.h } : next, true);
    else draft = hex;
  }

  async function eyedrop() {
    try {
      const result = await new EyeDropper().open();
      const next = hexToHsv(result.sRGBHex);
      if (next) update(next, true);
    } catch {
      // A dismissed eyedropper is not an error; the colour stays.
    }
  }

  $: saturation = Math.round(hsv.s * 100);
  $: brightness = Math.round(hsv.v * 100);
</script>

<!-- The colour field is a picture of the colour space; it does not mirror. -->
<div dir="ltr" class="space-y-3">
  <!-- The drawing takes the pointer; the two hidden inputs inside are the controls. -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    bind:this={area}
    class="relative h-36 w-full cursor-crosshair touch-none rounded-ui forced-colors:[forced-color-adjust:none] {areaFocused
      ? 'outline outline-2 outline-offset-2 outline-[var(--ui-focus)]'
      : ''}"
    style="background: linear-gradient(to top, black, transparent), linear-gradient(to right, white, hsl({hsv.h} 100% 50%))"
    on:pointerdown={(event) => press(event, 'area')}
    on:pointermove={move}
    on:pointerup={release}
    on:pointercancel={release}
  >
    <input
      type="range"
      class="sr-only"
      min="0"
      max="100"
      step="1"
      value={saturation}
      aria-label={saturationLabel}
      aria-valuetext={areaValueText(saturation, brightness, hex)}
      on:input={(event) => update({ ...hsv, s: Number(event.currentTarget.value) / 100 }, false)}
      on:change={() => dispatch('change', hex)}
      on:keydown={onAreaKey}
      on:focus={() => (areaFocused = true)}
      on:blur={() => (areaFocused = false)}
    />
    <input
      type="range"
      class="sr-only"
      tabindex="-1"
      min="0"
      max="100"
      step="1"
      value={brightness}
      aria-label={brightnessLabel}
      aria-valuetext={areaValueText(saturation, brightness, hex)}
      on:input={(event) => update({ ...hsv, v: Number(event.currentTarget.value) / 100 }, false)}
      on:change={() => dispatch('change', hex)}
      on:keydown={onAreaKey}
      on:focus={() => (areaFocused = true)}
      on:blur={() => (areaFocused = false)}
    />
    <span
      class="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas shadow-[0_0_0_1px_var(--ui-ink)]"
      style="left: {hsv.s * 100}%; top: {(1 - hsv.v) * 100}%; background: {hex}"
      aria-hidden="true"
    ></span>
  </div>

  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    bind:this={strip}
    class="relative h-3 w-full cursor-pointer touch-none rounded-ui forced-colors:[forced-color-adjust:none] max-sm:h-5 touch:h-5 {stripFocused
      ? 'outline outline-2 outline-offset-2 outline-[var(--ui-focus)]'
      : ''}"
    style="background: linear-gradient(to right, hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))"
    on:pointerdown={(event) => press(event, 'strip')}
    on:pointermove={move}
    on:pointerup={release}
    on:pointercancel={release}
  >
    <input
      type="range"
      class="sr-only"
      min="0"
      max="359"
      step="1"
      value={Math.round(hsv.h)}
      aria-label={hueLabel}
      aria-valuetext="{Math.round(hsv.h)}°, {hex}"
      on:input={(event) => update({ ...hsv, h: Number(event.currentTarget.value) }, false)}
      on:change={() => dispatch('change', hex)}
      on:keydown={onStripKey}
      on:focus={() => (stripFocused = true)}
      on:blur={() => (stripFocused = false)}
    />
    <span
      class="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas shadow-[0_0_0_1px_var(--ui-ink)] max-sm:h-6 max-sm:w-6 touch:h-6 touch:w-6"
      style="left: {(hsv.h / 360) * 100}%; background: hsl({hsv.h} 100% 50%)"
      aria-hidden="true"
    ></span>
  </div>

  <div class="flex items-end gap-2">
    <span
      class="h-9 w-9 shrink-0 rounded-ui border border-line-control forced-colors:[forced-color-adjust:none]"
      style="background: {hex}"
      aria-hidden="true"
    ></span>
    <div class="min-w-0 flex-1">
      <label for="{uid}-hex" class="mb-1 block text-whisper uppercase tracking-widest text-ink-soft">{hexLabel}</label>
      <input
        id="{uid}-hex"
        type="text"
        spellcheck="false"
        autocomplete="off"
        maxlength="7"
        bind:value={draft}
        class="h-9 w-full rounded-ui border border-line-control bg-surface px-2.5 font-mono text-sm uppercase text-ink outline-none transition-colors duration-fast focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)] max-sm:h-11 touch:h-11"
        on:change={commitDraft}
        on:keydown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commitDraft();
          }
        }}
      />
    </div>
    {#if canEyedrop}
      <button
        type="button"
        aria-label={eyedropperLabel}
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-ui border border-line-control text-ink-soft transition-colors duration-fast hover:border-ink-faint hover:bg-surface hover:text-ink max-sm:h-11 max-sm:w-11 touch:h-11 touch:w-11"
        on:click={eyedrop}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m14.5 6.5 3 3M4 20l1-4 9.5-9.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Zm11-15 1.5-1.5a2.1 2.1 0 0 1 3 3L18 8"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    {/if}
  </div>
</div>

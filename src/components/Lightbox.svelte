<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A full-screen viewer for a note's pictures. It is a modal dialog: Tab
   * stays inside, the page stops scrolling, Escape closes, and focus goes back
   * to whatever opened it.
   *
   * `items` is `{ src, alt, caption?, width?, height?, kind?, poster? }[]`;
   * `kind: 'video'` (or `type: 'video'`) shows a player with controls instead
   * of a picture: zoom and the stage gestures leave it alone, and the arrow
   * keys inside it drive the player rather than the viewer. `open` and `index`
   * are bindable. Keys: Left/Right move, + and - zoom, 0 resets. A double click
   * or a double tap toggles zoom, a drag pans a zoomed picture, two fingers
   * pinch, and a swipe sideways moves to the neighbour. The picture sits on
   * the media ground; the controls stay in the theme. The current zoom is
   * written to `data-zoom` on the stage. `change` is dispatched with the new
   * index, `close` when the viewer closes.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { isRtl, logicalKey, portal } from '../floating.js';
  import { fade, reducedMotion } from '../motion.js';
  import { closeOverlay, isTopModal, isTopOverlay, openOverlay } from '../overlay-stack.js';
  import { scrollLock } from '../scroll-lock.js';
  import IconButton from './IconButton.svelte';

  export let open = false;
  export let items = [];
  export let index = 0;
  export let loop = false;
  export let label = 'Pictures';
  export let closeLabel = 'Close';
  export let previousLabel = 'Previous picture';
  export let nextLabel = 'Next picture';
  export let zoomInLabel = 'Zoom in';
  export let zoomOutLabel = 'Zoom out';
  export let resetZoomLabel = 'Reset zoom';
  export let thumbnailsLabel = 'All pictures';
  export let counterText = (n, total) => `${n} of ${total}`;

  let className = '';
  export { className as class };

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  const STEP = 1.5;
  const DOUBLE_ZOOM = 2;
  const SWIPE = 50;

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const token = {};
  const captionId = `ui-lightbox-caption-${uid}`;
  let root;
  let stage;
  let picture;
  let strip;
  let lastFocused = null;
  let wasOpen = false;

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let gesturing = false;
  let wheeling = false;
  let wheelTimer = null;

  $: count = items.length;
  $: if (count && index > count - 1) index = count - 1;
  $: if (index < 0) index = 0;
  $: item = items[index] || null;
  $: atStart = index <= 0;
  $: atEnd = index >= count - 1;
  $: announcement = item ? [counterText(index + 1, count), item.alt].filter(Boolean).join(', ') : '';
  $: isVideo = Boolean(item && (item.kind === 'video' || item.type === 'video'));
  $: zoomed = zoom > MIN_ZOOM;

  // A new picture always starts whole and centred; a pan from the last one would point at nothing.
  let shownIndex = index;
  $: if (index !== shownIndex) {
    shownIndex = index;
    resetZoom();
    void revealThumbnail();
  }

  // The neighbours load while the current picture is looked at, so a step to either side is instant.
  $: if (open && count > 1 && typeof Image !== 'undefined') {
    for (const at of [index - 1, index + 1]) {
      const neighbour = items[(at + count) % count];
      if (neighbour && neighbour.kind !== 'video' && neighbour.type !== 'video' && (loop || (at >= 0 && at < count)))
        new Image().src = neighbour.src;
    }
  }

  function focusables() {
    if (!root) return [];
    return [...root.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null || element === document.activeElement,
    );
  }

  async function activate() {
    lastFocused = typeof document !== 'undefined' ? document.activeElement : null;
    await tick();
    root?.focus();
    void revealThumbnail();
  }

  function deactivate() {
    resetZoom();
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    lastFocused = null;
  }

  $: if (open && !wasOpen) {
    wasOpen = true;
    openOverlay(token, { modal: true });
    void activate();
  }
  $: if (!open && wasOpen) {
    wasOpen = false;
    closeOverlay(token);
    deactivate();
  }

  onDestroy(() => {
    clearTimeout(tapTimer);
    clearTimeout(wheelTimer);
    if (!wasOpen) return;
    wasOpen = false;
    closeOverlay(token);
    deactivate();
  });

  function close() {
    open = false;
    dispatch('close');
  }

  function go(next) {
    if (!count) return;
    let target = next;
    if (loop) target = (next + count) % count;
    else target = Math.max(0, Math.min(count - 1, next));
    if (target === index) return;
    index = target;
    dispatch('change', index);
  }

  async function revealThumbnail() {
    await tick();
    strip?.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  // How far a zoomed picture may travel before its edge leaves the stage's edge.
  function clampPan(x, y, level = zoom) {
    const box = stage?.getBoundingClientRect();
    const width = picture?.offsetWidth || 0;
    const height = picture?.offsetHeight || 0;
    const limitX = box ? Math.max(0, (width * level - box.width) / 2) : 0;
    const limitY = box ? Math.max(0, (height * level - box.height) / 2) : 0;
    return [Math.max(-limitX, Math.min(limitX, x)), Math.max(-limitY, Math.min(limitY, y))];
  }

  /**
   * Zooms about a point on the stage (its centre when none is given), so the
   * spot under a finger or a double click stays where it was.
   */
  function setZoom(level, point = null) {
    // A player has its own size; zooming it would fight its controls.
    if (isVideo) return;
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level));
    // A level a hair above one would leave a picture that cannot be panned but still counts as zoomed.
    const settled = next < 1.02 ? MIN_ZOOM : next;
    let x = panX;
    let y = panY;
    if (point && stage) {
      const box = stage.getBoundingClientRect();
      const offsetX = point.x - (box.left + box.width / 2);
      const offsetY = point.y - (box.top + box.height / 2);
      const ratio = settled / zoom;
      x = offsetX - (offsetX - panX) * ratio;
      y = offsetY - (offsetY - panY) * ratio;
    } else {
      x = panX * (settled / zoom);
      y = panY * (settled / zoom);
    }
    zoom = settled;
    [panX, panY] = settled === MIN_ZOOM ? [0, 0] : clampPan(x, y, settled);
  }

  function zoomIn() {
    setZoom(zoom * STEP);
  }
  function zoomOut() {
    setZoom(zoom / STEP);
  }
  function resetZoom() {
    zoom = MIN_ZOOM;
    panX = 0;
    panY = 0;
  }
  function toggleZoom(point) {
    if (zoomed) resetZoom();
    else setZoom(DOUBLE_ZOOM, point);
  }

  function onKeydown(event) {
    if (!open) return;
    if (event.key === 'Escape') {
      if (!isTopOverlay(token)) return;
      // A list or menu inside already took this Escape for itself.
      if (event.defaultPrevented) return;
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab') {
      if (!isTopModal(token)) return;
      const all = focusables();
      if (!all.length) {
        event.preventDefault();
        root?.focus();
        return;
      }
      const first = all[0];
      const last = all[all.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (!isTopOverlay(token) || event.altKey || event.ctrlKey || event.metaKey) return;
    // Inside the player the arrows and keys belong to the player.
    if (event.target?.closest?.('video')) return;
    if (logicalKey(event) === 'ArrowLeft') go(index - 1);
    else if (logicalKey(event) === 'ArrowRight') go(index + 1);
    else if (event.key === '+' || event.key === '=') zoomIn();
    else if (event.key === '-' || event.key === '_') zoomOut();
    else if (event.key === '0') resetZoom();
    else return;
    event.preventDefault();
  }

  // Pointer gestures: every finger or mouse on the stage is tracked, so one
  // pointer pans or swipes and two pinch, whatever the input device.
  const pointers = new Map();
  let start = null;
  let pinch = null;
  let lastTap = null;
  let tapTimer = null;
  let tapToggledAt = 0;

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function middle(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  // The previous and next buttons and the player sit on the stage; capturing
  // their pointer would swallow the click and steal the player's controls.
  function fromControl(event) {
    return Boolean(event.target?.closest?.('button, video'));
  }

  function onPointerDown(event) {
    if ((event.button !== undefined && event.button > 0) || fromControl(event)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesturing = true;
    if (pointers.size === 2) {
      stage?.setPointerCapture?.(event.pointerId);
      const [a, b] = [...pointers.values()];
      pinch = { distance: distance(a, b) || 1, zoom };
      start = null;
    } else if (pointers.size === 1) {
      start = { x: event.clientX, y: event.clientY, panX, panY, moved: false, type: event.pointerType };
    }
  }

  function onPointerMove(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      setZoom(pinch.zoom * (distance(a, b) / pinch.distance), middle(a, b));
      return;
    }
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      start.moved = true;
      stage?.setPointerCapture?.(event.pointerId);
    }
    if (zoomed) [panX, panY] = clampPan(start.panX + dx, start.panY + dy);
  }

  function onPointerUp(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pinch) {
      // The finger left on the glass after a pinch neither swipes nor taps.
      if (pointers.size < 2) pinch = null;
      start = null;
      gesturing = pointers.size > 0;
      return;
    }
    gesturing = pointers.size > 0;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const wasType = start.type;
    const moved = start.moved;
    start = null;
    if (event.type === 'pointercancel') return;
    if (!zoomed && Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) {
      // The next picture comes from the end side: the right, or the left in right-to-left text.
      const forward = isRtl(event.currentTarget) ? dx > 0 : dx < 0;
      go(index + (forward ? 1 : -1));
      return;
    }
    // A mouse has a real double click; a finger only has two taps close together.
    if (wasType === 'touch' && !moved) {
      const now = Date.now();
      const point = { x: event.clientX, y: event.clientY };
      if (lastTap && now - lastTap.time < 300 && distance(lastTap, point) < 30) {
        lastTap = null;
        tapToggledAt = now;
        toggleZoom(point);
      } else {
        lastTap = { ...point, time: now };
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => (lastTap = null), 300);
      }
    }
  }

  function onDoubleClick(event) {
    // Some touch browsers follow two taps with a dblclick of their own; the taps already toggled.
    if (Date.now() - tapToggledAt < 500 || fromControl(event)) return;
    toggleZoom({ x: event.clientX, y: event.clientY });
  }

  // The lightbox locks page scroll, so both mouse wheel and trackpad pinch zoom the picture.
  function onWheel(event) {
    if (isVideo) return;
    event.preventDefault();
    wheeling = true;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => (wheeling = false), 120);
    const scale = event.ctrlKey ? 100 : 260;
    setZoom(zoom * Math.exp(-event.deltaY / scale), { x: event.clientX, y: event.clientY });
  }

  $: still = gesturing || wheeling || reducedMotion();
</script>

<svelte:window on:keydown={onKeydown} />

{#if open && item}
  <div
    use:portal
    use:scrollLock
    bind:this={root}
    role="dialog"
    aria-modal="true"
    aria-label={label || undefined}
    aria-describedby={item.caption ? captionId : undefined}
    tabindex="-1"
    class="fixed inset-0 z-modal flex flex-col bg-media text-ink outline-none {className}"
    in:fade
    out:fade
  >
    <div class="flex shrink-0 items-center gap-2 border-b border-line bg-canvas px-3 py-2">
      <span class="min-w-0 flex-1 truncate text-xs tabular-nums text-ink-soft" aria-hidden="true" dir="auto">
        {counterText(index + 1, count)}
      </span>
      <IconButton
        label={zoomOutLabel}
        variant="ghost"
        size="sm"
        class="aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
        aria-disabled={zoomed ? undefined : 'true'}
        on:click={() => zoomed && zoomOut()}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7" />
          <path d="M8 11h6m2 5 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </IconButton>
      <IconButton
        label={zoomInLabel}
        variant="ghost"
        size="sm"
        class="aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
        aria-disabled={isVideo || zoom >= MAX_ZOOM ? 'true' : undefined}
        on:click={() => !isVideo && zoom < MAX_ZOOM && zoomIn()}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7" />
          <path d="M8 11h6m-3-3v6m5 2 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </IconButton>
      <IconButton
        label={resetZoomLabel}
        variant="ghost"
        size="sm"
        class="aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
        aria-disabled={zoomed ? undefined : 'true'}
        on:click={resetZoom}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </IconButton>
      <span class="mx-1 h-5 w-px bg-line" aria-hidden="true"></span>
      <IconButton label={closeLabel} variant="ghost" size="sm" tooltipText="" on:click={close}>
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </IconButton>
    </div>

    <!-- The stage is a pointer surface only; every gesture on it has a key or a button beside it. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={stage}
      data-zoom={zoom.toFixed(2)}
      class="ui-lightbox-stage relative flex min-h-0 flex-1 items-center justify-center overflow-hidden {zoomed
        ? gesturing
          ? 'cursor-grabbing'
          : 'cursor-grab'
        : 'cursor-zoom-in'}"
      on:pointerdown={onPointerDown}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
      on:dblclick={onDoubleClick}
      on:wheel={onWheel}
    >
      {#key item.src}
        {#if isVideo}
          <!-- svelte-ignore a11y-media-has-caption -->
          <video
            bind:this={picture}
            src={item.src}
            poster={item.poster || undefined}
            controls
            preload="metadata"
            playsinline
            aria-label={item.alt || undefined}
            class="ui-lightbox-picture block h-auto max-h-full w-auto max-w-full select-none object-contain"
            in:fade
          ></video>
        {:else}
          <img
            bind:this={picture}
            src={item.src}
            alt={item.alt || ''}
            width={item.width || undefined}
            height={item.height || undefined}
            draggable="false"
            class="ui-lightbox-picture block h-auto max-h-full w-auto max-w-full select-none object-contain"
            style="transform: translate3d({panX}px, {panY}px, 0) scale({zoom}); will-change: transform;{still
              ? ' transition: none;'
              : ''}"
            in:fade
          />
        {/if}
      {/key}

      {#if count > 1}
        <IconButton
          label={previousLabel}
          size="md"
          class="absolute start-3 top-1/2 -translate-y-1/2 bg-canvas shadow-overlay aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
          aria-disabled={!loop && atStart ? 'true' : undefined}
          on:click={() => go(index - 1)}
        >
          <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m15 6-6 6 6 6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </IconButton>
        <IconButton
          label={nextLabel}
          size="md"
          class="absolute end-3 top-1/2 -translate-y-1/2 bg-canvas shadow-overlay aria-disabled:cursor-not-allowed aria-disabled:opacity-30"
          aria-disabled={!loop && atEnd ? 'true' : undefined}
          on:click={() => go(index + 1)}
        >
          <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </IconButton>
      {/if}
    </div>

    {#if item.caption || count > 1}
      <div class="shrink-0 border-t border-line bg-canvas px-3 py-2">
        {#if item.caption}
          <p id={captionId} class="mx-auto max-w-prose text-center text-xs leading-relaxed text-ink">
            {item.caption}
          </p>
        {/if}
        {#if count > 1}
          <ul
            bind:this={strip}
            aria-label={thumbnailsLabel || undefined}
            class="ui-lightbox-strip flex gap-2 overflow-x-auto p-1 {item.caption ? 'mt-2' : ''} sm:justify-center"
          >
            {#each items as thumb, at}
              <li class="shrink-0">
                <!-- The picture is the content, so the current one is outlined in forced colours instead of filled. -->
                <button
                  type="button"
                  aria-label={thumb.alt || counterText(at + 1, count)}
                  aria-current={at === index ? 'true' : undefined}
                  class="block h-12 w-16 overflow-hidden rounded-ui border bg-surface outline-none transition-opacity duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {at ===
                  index
                    ? 'border-ink opacity-100 ring-1 ring-ink forced-colors:outline forced-colors:outline-2 forced-colors:outline-[Highlight]'
                    : 'border-line opacity-70 hover:opacity-100'}"
                  on:click={() => go(at)}
                >
                  {#if thumb.kind === 'video' || thumb.type === 'video'}
                    {#if thumb.poster}
                      <img
                        src={thumb.poster}
                        alt=""
                        loading="lazy"
                        draggable="false"
                        class="h-full w-full object-cover"
                      />
                    {:else}
                      <!-- svelte-ignore a11y-media-has-caption -->
                      <video
                        src={thumb.src}
                        muted
                        playsinline
                        preload="metadata"
                        aria-hidden="true"
                        tabindex="-1"
                        class="h-full w-full object-cover"
                      ></video>
                    {/if}
                  {:else}
                    <img src={thumb.src} alt="" loading="lazy" draggable="false" class="h-full w-full object-cover" />
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}

    <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
  </div>
{/if}

<style>
  .ui-lightbox-stage {
    touch-action: none;
  }
  .ui-lightbox-picture {
    transform-origin: center;
    transition: transform var(--ui-duration-base) var(--ui-ease-out);
    -webkit-user-drag: none;
  }
  .ui-lightbox-strip {
    scrollbar-width: thin;
  }
  @media (prefers-reduced-motion: reduce) {
    .ui-lightbox-picture {
      transition: none;
    }
  }
</style>

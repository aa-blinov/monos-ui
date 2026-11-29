<script>
  /**
   * A video player drawn in the kit instead of the browser's controls. The
   * picture sits above a control bar in the theme (play, seek with what is
   * buffered, time, volume, speed, captions, picture in picture, full screen),
   * so the controls read the same over any frame.
   *
   * `src` or `sources` (`{ src, type }[]`), `poster`, and `tracks`
   * (`{ src, kind?, srclang, label, default? }[]`, WebVTT) for captions. A click
   * on the picture plays and pauses, a double click goes full screen. In full
   * screen the bar steps aside while the video plays and nothing moves; it
   * never hides while paused or while focus is inside it.
   *
   * The player is a named region with one tab stop of its own; the shortcuts
   * people know work inside it: Space or K, the arrows, J and L, M, F (full
   * screen), C (captions), Home, End, a digit. `play()`, `pause()` and
   * `toggle()` are exported; the element's events are passed on.
   */
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import { handleMediaKey } from '../media-keys.js';
  import { reducedMotion } from '../motion.js';
  import MediaControls from './internal/MediaControls.svelte';
  import Spinner from './Spinner.svelte';

  export let src = '';
  export let sources = [];
  export let poster = '';
  export let tracks = [];
  export let label = '';
  export let preload = 'metadata';
  export let loop = false;
  export let muted = false;
  export let autoplay = false;
  export let aspect = '16 / 9';
  export let rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
  export let playLabel = 'Play';
  export let pauseLabel = 'Pause';
  export let muteLabel = 'Mute';
  export let unmuteLabel = 'Unmute';
  export let volumeLabel = 'Volume';
  export let seekLabel = 'Seek';
  export let speedLabel = 'Playback speed';
  export let captionsLabel = 'Captions';
  export let fullscreenLabel = 'Full screen';
  export let exitFullscreenLabel = 'Exit full screen';
  export let pipLabel = 'Picture in picture';
  export let loadingLabel = 'Loading';
  export let errorLabel = 'This video cannot be played.';
  export let timeText = (current, total) => `${current} of ${total}`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let root;
  let media;
  let paused = true;
  let started = false;
  let waiting = false;
  let failed = false;
  let fullscreen = false;
  let captionsOn = tracks.some((track) => track.default);
  let canFullscreen = false;
  let canPip = false;
  let idle = false;
  let idleTimer = null;
  let focusInside = false;

  onMount(() => {
    canFullscreen = Boolean(root?.requestFullscreen || media?.webkitEnterFullscreen);
    canPip = typeof document !== 'undefined' && document.pictureInPictureEnabled && !media?.disablePictureInPicture;
    document.addEventListener('fullscreenchange', onFullscreenChange);
  });

  onDestroy(() => {
    clearTimeout(idleTimer);
    if (typeof document !== 'undefined') document.removeEventListener('fullscreenchange', onFullscreenChange);
  });

  function onFullscreenChange() {
    fullscreen = document.fullscreenElement === root;
    wake();
  }

  export function play() {
    return media?.play();
  }
  export function pause() {
    media?.pause();
  }
  export function toggle() {
    if (media?.paused) void media.play()?.catch?.(() => {});
    else media?.pause();
  }

  async function toggleFullscreen() {
    if (!root) return;
    if (document.fullscreenElement) await document.exitFullscreen?.();
    else if (root.requestFullscreen) await root.requestFullscreen().catch(() => {});
    // iOS Safari has no element full screen, only the video's own.
    else media?.webkitEnterFullscreen?.();
  }

  async function togglePip() {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await media?.requestPictureInPicture();
    } catch {
      // A refused picture in picture leaves the video where it is.
    }
  }

  // Captions are the element's own text tracks; the kit only switches them.
  function toggleCaptions() {
    captionsOn = !captionsOn;
    applyCaptions();
  }
  function applyCaptions() {
    if (!media) return;
    const list = Array.from(media.textTracks || []).filter(
      (track) => track.kind === 'captions' || track.kind === 'subtitles',
    );
    list.forEach((track, index) => {
      track.mode = captionsOn && index === 0 ? 'showing' : 'hidden';
    });
  }

  // The bar steps aside only in full screen, while playing and untouched.
  function wake() {
    idle = false;
    clearTimeout(idleTimer);
    if (fullscreen && !paused && !focusInside) idleTimer = setTimeout(() => (idle = true), 2500);
  }
  $: (paused, fullscreen, focusInside, wake());
  $: barHidden = idle && fullscreen && !paused && !focusInside;
</script>

<!-- The region takes focus so the shortcuts work without first finding a button. -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
<div
  bind:this={root}
  role="region"
  aria-label={label || undefined}
  tabindex="0"
  class="group/video relative flex flex-col overflow-hidden rounded-ui border border-line bg-surface outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {fullscreen
    ? 'rounded-none border-0'
    : ''} {barHidden ? 'cursor-none' : ''} {className}"
  on:keydown={(event) => {
    wake();
    handleMediaKey(event, media, {
      fullscreen: canFullscreen ? toggleFullscreen : null,
      captions: tracks.length ? toggleCaptions : null,
    });
  }}
  on:pointermove={wake}
  on:focusin={() => (focusInside = root.contains(document.activeElement) && document.activeElement !== root)}
  on:focusout={() =>
    setTimeout(() => (focusInside = root?.contains(document.activeElement) && document.activeElement !== root))}
>
  <div class="relative min-h-0 flex-1 bg-media" style={fullscreen ? undefined : `aspect-ratio: ${aspect}`}>
    <!-- svelte-ignore a11y-media-has-caption a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <video
      bind:this={media}
      class="ui-video h-full w-full object-contain"
      src={src || undefined}
      poster={poster || undefined}
      {preload}
      {loop}
      {muted}
      {autoplay}
      playsinline
      on:click={toggle}
      on:dblclick={() => canFullscreen && toggleFullscreen()}
      on:play={(event) => {
        started = true;
        dispatch('play', event);
      }}
      on:pause={(event) => dispatch('pause', event)}
      on:ended={(event) => dispatch('ended', event)}
      on:timeupdate={(event) => dispatch('timeupdate', event)}
      on:waiting={() => (waiting = true)}
      on:playing={() => (waiting = false)}
      on:canplay={() => (waiting = false)}
      on:loadedmetadata={() => {
        failed = false;
        applyCaptions();
      }}
      on:error={(event) => {
        failed = true;
        dispatch('error', event);
      }}
    >
      <!-- A failing <source> reports on itself, not on the media element; once
           the last one fails there is nothing left to try. -->
      {#each sources as source, index}
        <source
          src={source.src}
          type={source.type}
          on:error={(event) => {
            if (index !== sources.length - 1) return;
            failed = true;
            dispatch('error', event);
          }}
        />
      {/each}
      {#each tracks as track}
        <track
          src={track.src}
          kind={track.kind || 'captions'}
          srclang={track.srclang}
          label={track.label}
          default={track.default}
        />
      {/each}
    </video>

    {#if failed}
      <div class="absolute inset-0 flex items-center justify-center bg-canvas p-6" role="alert">
        <p class="max-w-xs text-center text-sm text-ink-soft">{errorLabel}</p>
      </div>
    {:else if waiting && !paused}
      <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span class="rounded-ui bg-canvas p-3 shadow-overlay"><Spinner label={loadingLabel} /></span>
      </div>
    {:else if !started && paused}
      <!-- The first play is a large target over the poster; after that the bar is enough. -->
      <button
        type="button"
        aria-label={playLabel}
        class="absolute left-1/2 top-1/2 inline-flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-ui border border-ink bg-ink text-canvas shadow-overlay transition-[box-shadow,transform] duration-fast hover:shadow-[0_0_0_4px_color-mix(in_srgb,var(--ui-ink)_22%,transparent)] active:scale-[0.97] forced-colors:[forced-color-adjust:none] forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
        on:click={toggle}
      >
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
        </svg>
      </button>
    {/if}
  </div>

  {#if !failed}
    <div
      class="border-t border-line bg-surface px-2 py-1 transition-opacity duration-base {fullscreen
        ? 'absolute inset-x-0 bottom-0'
        : ''} {barHidden ? 'pointer-events-none opacity-0' : 'opacity-100'}"
      style={reducedMotion() ? 'transition: none' : undefined}
    >
      <MediaControls
        {media}
        kind="video"
        {rates}
        bind:paused
        hasCaptions={tracks.length > 0}
        {captionsOn}
        {canFullscreen}
        {fullscreen}
        {canPip}
        {playLabel}
        {pauseLabel}
        {muteLabel}
        {unmuteLabel}
        {volumeLabel}
        {seekLabel}
        {speedLabel}
        {captionsLabel}
        {fullscreenLabel}
        {exitFullscreenLabel}
        {pipLabel}
        {timeText}
        on:captions={toggleCaptions}
        on:fullscreen={toggleFullscreen}
        on:pip={togglePip}
      />
    </div>
  {/if}
</div>

<style>
  /* Captions in the kit's face and colours, readable over any frame. */
  .ui-video::cue {
    font-family: var(--ui-font);
    font-size: 0.95em;
    color: var(--ui-bg);
    background: color-mix(in srgb, var(--ui-ink) 88%, transparent);
  }
</style>

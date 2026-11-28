<script context="module">
  /** `75` → `1:15`, `3725` → `1:02:05`; an unknown length reads as `--:--`. */
  export function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
  }
</script>

<script>
  /**
   * The control row shared by AudioPlayer and VideoPlayer, so both players
   * behave and look the same. Internal. It reads the state from the media
   * element's own events and writes back through it; the player around it owns
   * the element, the keyboard shortcuts and, for video, full screen.
   *
   * Play is one button whose name follows the state (Play, Pause), as the
   * WAI-ARIA media examples do. The seek bar is a real range input whose value
   * is read as "1:23 of 4:56"; the buffered part is drawn behind it.
   */
  import { createEventDispatcher, onDestroy } from 'svelte';
  import IconButton from '../IconButton.svelte';
  import Menu from '../Menu.svelte';

  export let media = null;
  export let kind = 'audio';
  export let rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
  // A player with its own large play button hides the one in the row.
  export let showPlay = true;
  export let hasCaptions = false;
  export let captionsOn = false;
  export let canFullscreen = false;
  export let fullscreen = false;
  export let canPip = false;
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
  export let timeText = (current, total) => `${current} of ${total}`;

  const dispatch = createEventDispatcher();

  export let paused = true;
  export let currentTime = 0;
  export let duration = NaN;
  let buffered = 0;
  let volume = 1;
  let muted = false;
  let rate = 1;
  let attached = null;

  const events = [
    'play',
    'pause',
    'ended',
    'timeupdate',
    'durationchange',
    'loadedmetadata',
    'progress',
    'volumechange',
    'ratechange',
    'seeked',
  ];

  function read() {
    if (!media) return;
    paused = media.paused;
    currentTime = media.currentTime || 0;
    duration = media.duration;
    volume = media.volume;
    muted = media.muted;
    rate = media.playbackRate;
    const ranges = media.buffered;
    buffered = ranges && ranges.length ? ranges.end(ranges.length - 1) : 0;
  }

  // The element can arrive after mount (bind:this in the player), so listeners follow it.
  $: if (media !== attached) {
    for (const name of events) attached?.removeEventListener(name, read);
    attached = media;
    for (const name of events) media?.addEventListener(name, read);
    read();
  }

  onDestroy(() => {
    for (const name of events) attached?.removeEventListener(name, read);
  });

  $: known = Number.isFinite(duration) && duration > 0;
  $: played = known ? (currentTime / duration) * 100 : 0;
  $: loaded = known ? Math.min(100, (buffered / duration) * 100) : 0;
  $: speedItems = rates.map((value) => ({ value, label: `${value}×`, checked: value === rate }));

  export function toggle() {
    if (!media) return;
    if (media.paused) void media.play()?.catch?.(() => {});
    else media.pause();
  }

  function seek(event) {
    if (media && known) media.currentTime = Number(event.currentTarget.value);
  }

  function setVolume(event) {
    if (!media) return;
    media.volume = Number(event.currentTarget.value);
    if (media.volume > 0) media.muted = false;
  }
</script>

<!-- A timeline runs left to right in every language, as on the media sites people know. -->
<div dir="ltr" class="flex flex-wrap items-center gap-x-2 gap-y-1">
  {#if showPlay}
    <IconButton label={paused ? playLabel : pauseLabel} variant="ghost" size="sm" on:click={toggle}>
      {#if paused}
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
        </svg>
      {:else}
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6.5" y="5" width="4" height="14" rx="1" />
          <rect x="13.5" y="5" width="4" height="14" rx="1" />
        </svg>
      {/if}
    </IconButton>
  {/if}

  <span class="shrink-0 text-whisper tabular-nums text-ink-soft" aria-hidden="true">{formatTime(currentTime)}</span>
  <input
    type="range"
    class="ui-media-range min-w-24 flex-1"
    min="0"
    max={known ? duration : 0}
    step="0.1"
    value={currentTime}
    disabled={!known}
    aria-label={seekLabel}
    aria-valuetext={timeText(formatTime(currentTime), formatTime(duration))}
    style="--ui-media-played: {played}%; --ui-media-loaded: {loaded}%"
    on:input={seek}
  />
  <span class="shrink-0 text-whisper tabular-nums text-ink-soft" aria-hidden="true">{formatTime(duration)}</span>

  <IconButton
    label={muted || volume === 0 ? unmuteLabel : muteLabel}
    variant="ghost"
    size="sm"
    on:click={() => media && (media.muted = !media.muted)}
  >
    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
      {#if muted || volume === 0}
        <path d="m16 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      {:else}
        <path
          d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
      {/if}
    </svg>
  </IconButton>
  <!-- A phone sets volume with its own buttons (iOS ignores the property), so the slider is for a pointer. -->
  <input
    type="range"
    class="ui-media-range w-20 max-sm:hidden touch:hidden"
    min="0"
    max="1"
    step="0.05"
    value={muted ? 0 : volume}
    aria-label={volumeLabel}
    aria-valuetext="{Math.round((muted ? 0 : volume) * 100)}%"
    style="--ui-media-played: {(muted ? 0 : volume) * 100}%; --ui-media-loaded: 0%"
    on:input={setVolume}
  />

  {#if rates.length > 1}
    <Menu
      items={speedItems}
      label={speedLabel}
      align="end"
      placement={kind === 'video' ? 'top' : 'bottom'}
      width="auto"
      on:select={(event) => media && (media.playbackRate = event.detail.value)}
    >
      <svelte:fragment slot="trigger" let:toggle={openMenu} let:triggerProps>
        <button
          type="button"
          {...triggerProps}
          aria-label="{speedLabel}, {rate}×"
          class="inline-flex h-7 min-w-9 items-center justify-center rounded-ui px-1.5 text-whisper font-bold tabular-nums text-ink-soft transition-colors duration-fast hover:bg-surface-2 hover:text-ink max-sm:h-11 max-sm:min-w-11 touch:h-11 touch:min-w-11"
          on:click={openMenu}>{rate}×</button
        >
      </svelte:fragment>
    </Menu>
  {/if}

  {#if hasCaptions}
    <IconButton
      label={captionsLabel}
      variant="ghost"
      size="sm"
      pressed={captionsOn}
      on:click={() => dispatch('captions')}
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke="currentColor" stroke-width="1.7" />
        <path
          d="M10.5 10.2a2 2 0 1 0 0 3.6M17 10.2a2 2 0 1 0 0 3.6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        />
      </svg>
    </IconButton>
  {/if}

  {#if canPip}
    <IconButton label={pipLabel} variant="ghost" size="sm" on:click={() => dispatch('pip')}>
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke="currentColor" stroke-width="1.7" />
        <rect x="12" y="11.5" width="6" height="4.5" rx="1" fill="currentColor" />
      </svg>
    </IconButton>
  {/if}

  {#if canFullscreen}
    <IconButton
      label={fullscreen ? exitFullscreenLabel : fullscreenLabel}
      variant="ghost"
      size="sm"
      on:click={() => dispatch('fullscreen')}
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {#if fullscreen}
          <path
            d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        {:else}
          <path
            d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        {/if}
      </svg>
    </IconButton>
  {/if}
</div>

<style>
  /* The played part is ink, the buffered part a stronger line, the rest a hairline. */
  .ui-media-range {
    -webkit-appearance: none;
    appearance: none;
    height: 24px;
    cursor: pointer;
    background: transparent;
  }
  .ui-media-range:disabled {
    cursor: default;
    opacity: 0.5;
  }
  .ui-media-range::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: var(--ui-radius);
    background: linear-gradient(
      to right,
      var(--ui-ink) 0,
      var(--ui-ink) var(--ui-media-played),
      var(--ui-line-strong) var(--ui-media-played),
      var(--ui-line-strong) var(--ui-media-loaded),
      var(--ui-surface-2) var(--ui-media-loaded),
      var(--ui-surface-2) 100%
    );
  }
  .ui-media-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    height: 14px;
    width: 14px;
    margin-top: -5px;
    border: 2px solid var(--ui-bg);
    border-radius: 9999px;
    background: var(--ui-ink);
  }
  .ui-media-range::-moz-range-track {
    height: 4px;
    border-radius: var(--ui-radius);
    background: linear-gradient(
      to right,
      var(--ui-line-strong) 0,
      var(--ui-line-strong) var(--ui-media-loaded),
      var(--ui-surface-2) var(--ui-media-loaded),
      var(--ui-surface-2) 100%
    );
  }
  .ui-media-range::-moz-range-progress {
    height: 4px;
    border-radius: var(--ui-radius);
    background: var(--ui-ink);
  }
  .ui-media-range::-moz-range-thumb {
    height: 14px;
    width: 14px;
    border: 2px solid var(--ui-bg);
    border-radius: 9999px;
    background: var(--ui-ink);
  }
  .ui-media-range:focus-visible {
    outline: 2px solid var(--ui-focus);
    outline-offset: 4px;
    border-radius: var(--ui-radius);
  }
  @media (pointer: coarse) {
    .ui-media-range {
      height: 44px;
    }
    .ui-media-range::-webkit-slider-thumb {
      height: 20px;
      width: 20px;
      margin-top: -8px;
    }
    .ui-media-range::-moz-range-thumb {
      height: 20px;
      width: 20px;
    }
  }
  /* High contrast drops the gradient; the track and thumb take system colours. */
  @media (forced-colors: active) {
    .ui-media-range::-webkit-slider-runnable-track {
      background: CanvasText;
    }
    .ui-media-range::-webkit-slider-thumb {
      background: Highlight;
      border-color: Canvas;
    }
    .ui-media-range::-moz-range-thumb {
      background: Highlight;
      border-color: Canvas;
    }
  }
</style>

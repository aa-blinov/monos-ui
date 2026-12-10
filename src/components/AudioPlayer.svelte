<script>
  /**
   * An audio player drawn in the kit instead of the browser's controls: a large
   * play button, a title and a second line, a seek bar with what is buffered,
   * the time, volume and playback speed. A voice memo, a podcast, a recording
   * attached to a note.
   *
   * `src` is one file; `sources` (`{ src, type }[]`) offers several formats.
   * The player is a named region with one tab stop of its own; inside it the
   * shortcuts people know from media sites work (Space or K, the arrows, J and
   * L, M, Home, End, a digit), and every control is reachable by Tab.
   *
   * `play()`, `pause()` and `toggle()` are exported for `bind:this`. The
   * element's own events (`play`, `pause`, `ended`, `timeupdate`, `error`) are
   * passed on.
   */
  import { createEventDispatcher } from 'svelte';
  import { handleMediaKey } from '../media-keys.js';
  import MediaControls from './internal/MediaControls.svelte';

  export let src = '';
  export let sources = [];
  export let title = '';
  export let subtitle = '';
  export let label = '';
  export let preload = 'metadata';
  export let loop = false;
  export let autoplay = false;
  export let rates = [0.75, 1, 1.25, 1.5, 2];
  export let playLabel = 'Play';
  export let pauseLabel = 'Pause';
  export let muteLabel = 'Mute';
  export let unmuteLabel = 'Unmute';
  export let volumeLabel = 'Volume';
  export let seekLabel = 'Seek';
  export let speedLabel = 'Playback speed';
  export let errorLabel = 'This recording cannot be played.';
  export let timeText = (current, total) => `${current} of ${total}`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let media;
  let paused = true;
  let failed = false;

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
</script>

<!-- The region takes focus so the shortcuts work without first finding a button. -->
<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
<div
  role="region"
  aria-label={label || title || undefined}
  tabindex="0"
  class="rounded-ui border border-line bg-surface p-3 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {className}"
  on:keydown={(event) => handleMediaKey(event, media)}
>
  <!-- svelte-ignore a11y-media-has-caption -->
  <audio
    bind:this={media}
    src={src || undefined}
    {preload}
    {loop}
    {autoplay}
    on:play={(event) => dispatch('play', event)}
    on:pause={(event) => dispatch('pause', event)}
    on:ended={(event) => dispatch('ended', event)}
    on:timeupdate={(event) => dispatch('timeupdate', event)}
    on:loadedmetadata={() => (failed = false)}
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
  </audio>

  <div class="flex items-center gap-3">
    <button
      type="button"
      aria-label={paused ? playLabel : pauseLabel}
      disabled={failed}
      class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-ui border border-ink bg-ink text-canvas transition-[box-shadow,transform] duration-fast hover:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ui-ink)_18%,transparent)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 forced-colors:[forced-color-adjust:none] forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
      on:click={toggle}
    >
      {#if paused}
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
        </svg>
      {:else}
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6.5" y="5" width="4" height="14" rx="1" />
          <rect x="13.5" y="5" width="4" height="14" rx="1" />
        </svg>
      {/if}
    </button>
    <div class="min-w-0 flex-1">
      {#if title || $$slots.default}
        <p class="truncate text-sm font-bold text-ink" dir="auto"><slot>{title}</slot></p>
      {/if}
      {#if subtitle}
        <p class="truncate text-xs text-ink-soft" dir="auto">{subtitle}</p>
      {/if}
    </div>
  </div>

  {#if failed}
    <p class="mt-3 text-xs text-danger-text" role="alert">{errorLabel}</p>
  {:else}
    <div class="mt-2">
      <MediaControls
        {media}
        kind="audio"
        showPlay={false}
        {rates}
        bind:paused
        {playLabel}
        {pauseLabel}
        {muteLabel}
        {unmuteLabel}
        {volumeLabel}
        {seekLabel}
        {speedLabel}
        {timeText}
      />
    </div>
  {/if}
</div>

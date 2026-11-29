<script>
  /**
   * A picture in a text, with a caption and a credit. The box keeps the
   * picture's proportions before it loads, so the text does not jump, and shows
   * a placeholder meanwhile: a pulse, or a tiny blurred `placeholder` image.
   * The picture loads lazily and decodes off the main thread; `srcset` and
   * `sizes` pass through for responsive sources.
   *
   * `alt` is required. It describes the picture to someone who cannot see it;
   * an empty `alt` marks a decorative picture, which a screen reader skips, so
   * use it only when the caption or the text already says everything. If the
   * picture fails, the box shows `errorLabel` and keeps `alt` as its name.
   *
   * fit: cover | contain
   *
   * `ratio` is a CSS aspect ratio ("16 / 9"); without it, `width` and
   * `height` give one. `zoom` opens the picture in a Lightbox from a button
   * named `zoomLabel` and the alt text.
   */
  import Lightbox from './Lightbox.svelte';
  import Skeleton from './Skeleton.svelte';

  export let src = '';
  export let alt = undefined;
  export let srcset = undefined;
  export let sizes = undefined;
  export let width = undefined;
  export let height = undefined;
  export let ratio = '';
  export let fit = 'cover';
  export let caption = '';
  export let credit = '';
  export let placeholder = '';
  export let loading = 'lazy';
  export let zoom = false;
  export let zoomLabel = 'Open picture';
  export let closeLabel = 'Close';
  export let errorLabel = 'The picture could not be loaded';

  let className = '';
  export { className as class };

  let image;
  let loaded = false;
  let failed = false;
  let open = false;
  let shown = '';

  // A new source starts over: placeholder, then the picture or the error.
  $: if (src !== shown) {
    shown = src;
    loaded = false;
    failed = false;
  }

  $: if (alt === undefined && typeof console !== 'undefined' && import.meta.env?.PROD !== true) {
    console.warn('Figure: `alt` is required; pass alt="" only for a decorative picture.');
  }

  $: aspect = ratio || (Number(width) > 0 && Number(height) > 0 ? `${width} / ${height}` : '');
  $: name = alt || caption || '';
  // Inline, because a text style such as Prose sets `height: auto` on every
  // image, which would shrink a picture inside its proportioned box.
  $: sizing = aspect ? 'width: 100%; height: 100%; margin: 0' : 'margin: 0';

  // A cached picture can finish before the listener exists; the element says so.
  function check(node) {
    if (node.complete) {
      if (node.naturalWidth > 0) loaded = true;
      else if (node.currentSrc || node.src) failed = true;
    }
    return {};
  }
</script>

<figure class="m-0 min-w-0 {className}">
  <div
    class="relative overflow-hidden rounded-ui border border-line bg-surface {aspect || loaded || failed
      ? ''
      : 'min-h-48'}"
    style={aspect ? `aspect-ratio: ${aspect}` : undefined}
  >
    {#if !loaded && !failed}
      {#if placeholder}
        <img
          src={placeholder}
          alt=""
          aria-hidden="true"
          class="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
        />
      {:else}
        <Skeleton height="100%" class="absolute inset-0" />
      {/if}
    {/if}

    {#if failed}
      <div
        role="img"
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : 'true'}
        class="flex h-full min-h-32 w-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-ink-soft"
      >
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M3 3l18 18"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span aria-hidden="true">{errorLabel}</span>
        {#if alt}<span class="text-ink-faint" aria-hidden="true">{alt}</span>{/if}
      </div>
    {:else if zoom}
      <button
        type="button"
        aria-label={name ? `${zoomLabel}: ${name}` : zoomLabel}
        class="{aspect
          ? 'absolute inset-0'
          : 'relative'} block w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
        on:click={() => (open = true)}
      >
        <img
          bind:this={image}
          use:check
          {src}
          {srcset}
          {sizes}
          {width}
          {height}
          alt={alt ?? ''}
          {loading}
          decoding="async"
          style={sizing}
          class="block w-full transition-opacity duration-base {aspect ? 'absolute inset-0' : 'relative'} {fit ===
          'contain'
            ? 'object-contain'
            : 'object-cover'} {loaded ? 'opacity-100' : 'opacity-0'}"
          on:load={() => (loaded = true)}
          on:error={() => (failed = true)}
        />
      </button>
    {:else}
      <img
        bind:this={image}
        use:check
        {src}
        {srcset}
        {sizes}
        {width}
        {height}
        alt={alt ?? ''}
        {loading}
        decoding="async"
        style={sizing}
        class="block w-full transition-opacity duration-base {aspect ? 'absolute inset-0' : 'relative'} {fit ===
        'contain'
          ? 'object-contain'
          : 'object-cover'} {loaded ? 'opacity-100' : 'opacity-0'}"
        on:load={() => (loaded = true)}
        on:error={() => (failed = true)}
      />
    {/if}
  </div>

  {#if caption || credit || $$slots.caption}
    <figcaption class="mt-2 text-xs leading-relaxed text-ink-soft">
      {#if $$slots.caption}<slot name="caption" />{:else if caption}<span>{caption}</span>{/if}
      {#if credit}<span class="text-ink-faint">{caption || $$slots.caption ? ` ${credit}` : credit}</span>{/if}
    </figcaption>
  {/if}
</figure>

{#if zoom && !failed}
  <Lightbox
    bind:open
    items={[{ src, alt: alt ?? '', caption: caption || undefined, width, height }]}
    label={name || zoomLabel}
    {closeLabel}
  />
{/if}

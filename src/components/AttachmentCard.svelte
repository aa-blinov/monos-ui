<script context="module">
  // Two-part endings belong together: "backup.tar.gz" is a tarball, not a ".gz".
  const COMPOUND = ['tar.gz', 'tar.bz2', 'tar.xz', 'tar.zst'];
  const ARCHIVE_EXT = ['zip', '7z', 'rar', 'gz', 'tgz', 'bz2', 'xz', 'tar', 'zst'];
  const TEXT_EXT = ['txt', 'md', 'markdown', 'csv', 'json', 'xml', 'yaml', 'yml', 'log', 'rtf'];
  const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg', 'heic', 'bmp'];
  const VIDEO_EXT = ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'];
  const AUDIO_EXT = ['mp3', 'm4a', 'wav', 'ogg', 'oga', 'flac', 'aac', 'opus'];

  /**
   * Splits a file name into the part that may be shortened and the ending that
   * must stay: `{ stem: 'report-final', ext: '.pdf' }`. A leading dot
   * (`.env`) or a long tail is not an extension.
   */
  export function splitName(name = '') {
    const lower = name.toLowerCase();
    const compound = COMPOUND.find((ending) => lower.endsWith(`.${ending}`) && lower.length > ending.length + 1);
    if (compound) return { stem: name.slice(0, -(compound.length + 1)), ext: name.slice(-(compound.length + 1)) };
    const dot = name.lastIndexOf('.');
    if (dot <= 0 || name.length - dot > 9) return { stem: name, ext: '' };
    return { stem: name.slice(0, dot), ext: name.slice(dot) };
  }

  /** image | video | audio | pdf | archive | text | other, from the MIME type, then the name. */
  export function fileKind(type = '', name = '') {
    const mime = type.toLowerCase();
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime === 'application/pdf') return 'pdf';
    if (/zip|compressed|x-tar|gzip|x-7z|rar|bzip|x-xz|zstd/.test(mime)) return 'archive';
    if (mime.startsWith('text/') || /json|xml|yaml|markdown/.test(mime)) return 'text';
    const ext = name.toLowerCase().split('.').pop();
    if (!name.includes('.')) return 'other';
    if (IMAGE_EXT.includes(ext)) return 'image';
    if (VIDEO_EXT.includes(ext)) return 'video';
    if (AUDIO_EXT.includes(ext)) return 'audio';
    if (ext === 'pdf') return 'pdf';
    if (ARCHIVE_EXT.includes(ext)) return 'archive';
    if (TEXT_EXT.includes(ext)) return 'text';
    return 'other';
  }

  /**
   * `2048` → `2 kB` in English, `2 кБ` in Russian. Steps are 1024, as a file
   * manager counts. Bytes are written out in full: the short form reads
   * "512 byte" in English, which looks like a mistake.
   */
  export function formatFileSize(bytes, locale = undefined) {
    if (!Number.isFinite(bytes) || bytes < 0) return '';
    const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];
    let value = bytes;
    let step = 0;
    while (value >= 1024 && step < units.length - 1) {
      value /= 1024;
      step += 1;
    }
    try {
      return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: units[step],
        unitDisplay: step === 0 ? 'long' : 'short',
        maximumFractionDigits: step === 0 || value >= 100 ? 0 : 1,
      }).format(value);
    } catch {
      return `${Math.round(value)} ${['B', 'KB', 'MB', 'GB', 'TB'][step]}`;
    }
  }
</script>

<script>
  /**
   * One file attached to a note. The card body is a button that dispatches
   * `open`; beside it sit a download link when there is an `href` and a remove
   * button (`remove`) when `removable`.
   *
   * The name is shortened in the middle so its extension stays in view
   * (`very-long-na….pdf`); the full name is the `title` and the accessible
   * name. `size` is in bytes and formatted for `locale`; `meta` is a ready
   * line shown instead of the formatted size, for a file whose size the
   * host only has as text ("PDF · 2.4 MB" from a messenger). `progress` (0 to 100)
   * draws an upload in progress, `null` means none; `error` replaces the size
   * with a message and marks the card. `preview` is a thumbnail for an image.
   */
  import { createEventDispatcher } from 'svelte';
  import IconButton from './IconButton.svelte';
  import Progress from './Progress.svelte';

  export let name = '';
  export let size = null;
  export let meta = '';
  export let type = '';
  export let href = '';
  export let preview = '';
  export let progress = null;
  export let error = '';
  export let removable = false;
  export let locale = undefined;
  export let removeLabel = 'Remove';
  export let downloadLabel = 'Download';
  export let uploadingLabel = 'Uploading';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  let previewFailed = false;

  $: parts = splitName(name);
  $: kind = fileKind(type, name);
  $: sizeText = formatFileSize(size, locale);
  $: uploading = progress !== null && progress !== undefined && !error;
  $: percent = Math.round(Math.min(100, Math.max(0, Number(progress) || 0)));
  $: percentText = new Intl.NumberFormat(locale, { style: 'percent' }).format(percent / 100);
  $: showPreview = kind === 'image' && preview && !previewFailed;
  $: (preview, (previewFailed = false));
</script>

<div
  class="rounded-ui border bg-canvas p-1.5 transition-colors duration-fast {error
    ? 'border-danger'
    : 'border-line hover:border-line-strong'} {className}"
  data-kind={kind}
>
  <div class="flex items-center gap-1">
    <button
      type="button"
      title={name}
      class="flex min-w-0 flex-1 items-center gap-3 rounded-ui p-1 text-start outline-none transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
      on:click={() => dispatch('open')}
    >
      <span
        class="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-ui border border-line bg-surface text-ink-soft"
        aria-hidden="true"
      >
        {#if showPreview}
          <img src={preview} alt="" class="h-full w-full object-cover" on:error={() => (previewFailed = true)} />
        {:else}
          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            {#if kind === 'image'}
              <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="m4 18 5.5-5.5 4 4 2.5-2.5L20.5 18" />
            {:else if kind === 'video'}
              <rect x="3.5" y="5.5" width="12" height="13" rx="2" />
              <path d="m15.5 10.5 5-3v9l-5-3" />
            {:else if kind === 'audio'}
              <path d="M9 18V6l10-2v12" />
              <circle cx="6.5" cy="18" r="2.5" />
              <circle cx="16.5" cy="16" r="2.5" />
            {:else if kind === 'archive'}
              <path d="M6 3.5h8l4 4v13H6z" />
              <path d="M10 3.5v2m0 2v2m0 2v2m-1 1.5h2v3H9z" />
            {:else}
              <path d="M6 3.5h8l4 4v13H6z" />
              <path d="M14 3.5v4h4" />
              {#if kind === 'pdf'}
                <path d="M9 17v-4h1.5a1.25 1.25 0 0 1 0 2.5H9m5 1.5v-4h1.75M14 15h1.5" />
              {:else if kind === 'text'}
                <path d="M9 12h6m-6 3h6m-6 3h4" />
              {/if}
            {/if}
          </svg>
        {/if}
      </span>
      <span class="min-w-0 flex-1">
        <span class="sr-only">{name}</span>
        <!-- The stem shrinks and the extension does not, so the ellipsis lands in the middle. -->
        <span class="flex min-w-0 text-xs font-bold text-ink" dir="ltr" aria-hidden="true">
          <span class="min-w-0 truncate" data-part="stem" dir="auto">{parts.stem}</span>
          {#if parts.ext}<span class="shrink-0" data-part="ext">{parts.ext}</span>{/if}
        </span>
        <span class="mt-0.5 block text-whisper uppercase tracking-widest">
          {#if error}
            <span class="normal-case tracking-normal text-danger-text"><bdi>{error}</bdi></span>
          {:else if uploading}
            <span class="text-ink-soft"><bdi>{uploadingLabel} {percentText}</bdi></span>
          {:else if meta}
            <span class="text-ink-soft"><bdi>{meta}</bdi></span>
          {:else}
            <span class="text-ink-soft"><bdi>{sizeText}</bdi></span>
          {/if}
        </span>
      </span>
    </button>

    {#if href && !uploading && !error}
      <a
        {href}
        download={name || ''}
        aria-label="{downloadLabel} {name}"
        title={downloadLabel}
        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-ui text-ink-soft outline-none transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4v11m0 0-4-4m4 4 4-4M5 19.5h14"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </a>
    {/if}

    {#if removable}
      <IconButton
        label="{removeLabel} {name}"
        tooltipText={removeLabel}
        variant="ghost"
        size="sm"
        class="shrink-0"
        on:click={() => dispatch('remove')}
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </IconButton>
    {/if}
  </div>
  <!-- A progress bar inside the button would be flattened into its name, so it sits under the row. -->
  {#if uploading}
    <div class="px-1 pb-1 pt-1.5">
      <Progress value={percent} size="sm" label="{uploadingLabel} {name}" />
    </div>
  {/if}
</div>

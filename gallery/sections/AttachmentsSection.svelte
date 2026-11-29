<script>
  import { locale } from '../locale.js';
  import { AttachmentCard, Kbd, Lightbox, toast } from '../../src/index.js';

  // The pictures are rendered for the gallery with ffmpeg's test sources:
  // original content, no licence to carry.
  const base = import.meta.env.BASE_URL;
  const photo = (file) => `${base}media/photos/${file}`;

  const pictures = [
    {
      src: photo('mandelbrot.jpg'),
      alt: 'The edge of the Mandelbrot set: a green bulb above a seam of orange and blue spirals',
      caption: 'Seahorse valley, the first render that came out sharp.',
      width: 960,
      height: 640,
    },
    {
      src: photo('rule-30.jpg'),
      alt: 'Rule 30 cellular automaton: dark triangles scattered through a cream maze of cells',
      caption: 'Rule 30, eighty generations.',
      width: 960,
      height: 640,
    },
    {
      src: photo('life-colony.jpg'),
      alt: 'A Game of Life colony: yellow live cells over dark mould on a teal ground',
      width: 960,
      height: 640,
    },
    {
      src: photo('dusk-spiral.jpg'),
      alt: 'A spiral gradient from deep blue through sand to coral',
      caption: 'Palette test for the dusk theme.',
      width: 960,
      height: 640,
    },
    {
      src: photo('moss-rings.jpg'),
      alt: 'A conic gradient from dark moss green to pale cream',
      caption: 'Palette test for the moss theme.',
      width: 960,
      height: 640,
    },
  ];

  let open = false;
  let index = 0;

  function show(at) {
    index = at;
    open = true;
  }

  let files = [
    { id: 'brief', name: 'kitchen-garden-planting-plan-spring-final.pdf', size: 2_412_544, type: 'application/pdf' },
    { id: 'export', name: 'notes-export-2026-11.zip', size: 18_874_368, type: 'application/zip' },
    {
      id: 'photo',
      name: 'seahorse-valley.jpg',
      size: 73_805,
      type: 'image/jpeg',
      preview: photo('mandelbrot.jpg'),
      href: photo('mandelbrot.jpg'),
      opens: 0,
    },
    { id: 'memo', name: 'voice-memo-greenhouse.m4a', size: 845_210, type: 'audio/mp4', progress: 42 },
    {
      id: 'scan',
      name: 'receipt-scan.heic',
      size: 3_145_728,
      type: 'image/heic',
      error: 'Upload failed. The file type is not supported.',
    },
  ];

  function remove(id) {
    const file = files.find((entry) => entry.id === id);
    files = files.filter((entry) => entry.id !== id);
    toast({ title: 'Attachment removed', description: file?.name });
  }

  function openFile(file) {
    if (file.preview) show(file.opens);
    else toast({ title: 'Opening', description: file.name });
  }
</script>

<section id="attachments" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Pictures and attachments</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    A note's pictures open in a full-screen viewer: <Kbd>←</Kbd>
    <Kbd>→</Kbd> to move, <Kbd>+</Kbd>
    <Kbd>−</Kbd> and <Kbd>0</Kbd> to zoom, a double click, a drag, a pinch or a swipe; files sit in cards with their size,
    an upload's progress or its error.
  </p>

  <div class="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <article class="rounded-ui border border-line bg-canvas p-5 shadow-rest">
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Note · Generative sketches</p>
      <h3 class="mt-1 text-base font-bold tracking-tight">Renders from the weekend</h3>
      <p class="mt-2 text-xs leading-relaxed text-ink-soft">
        Five frames from the test sources, kept for the theme palettes. The first two are the keepers.
      </p>
      <ul class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Pictures in this note">
        {#each pictures as picture, at}
          <li>
            <button
              type="button"
              class="group block aspect-[3/2] w-full overflow-hidden rounded-ui border border-line bg-surface outline-none transition-colors duration-fast hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
              aria-label="Open picture {at + 1} of {pictures.length}: {picture.alt}"
              on:click={() => show(at)}
            >
              <img
                src={picture.src}
                alt=""
                loading="lazy"
                width={picture.width}
                height={picture.height}
                class="h-full w-full object-cover transition-transform duration-base ease-ui-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </button>
          </li>
        {/each}
      </ul>
    </article>

    <div>
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Attachments · {files.length}</p>
      <ul class="mt-2 space-y-2">
        {#each files as file (file.id)}
          <li>
            <AttachmentCard
              name={file.name}
              size={file.size}
              type={file.type}
              preview={file.preview || ''}
              progress={file.progress ?? null}
              error={file.error || ''}
              href={file.href || ''}
              locale={$locale}
              removable
              on:open={() => openFile(file)}
              on:remove={() => remove(file.id)}
            />
          </li>
        {/each}
      </ul>
    </div>
  </div>

  <Lightbox bind:open bind:index items={pictures} label="Renders from the weekend" />
</section>

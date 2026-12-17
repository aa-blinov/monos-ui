<script>
  import {
    AspectRatio,
    BackToTop,
    Button,
    FocusTrap,
    ImageCompare,
    JsonViewer,
    Marquee,
    Portal,
    ReadingProgress,
    SignaturePad,
    StatusDot,
    Watermark,
  } from '../../src/index.js';

  const base = import.meta.env.BASE_URL;
  const photo = (file) => `${base}media/photos/${file}`;

  let trapActive = false;
  const sampleJson = {
    kit: '@monos/ui',
    version: '3.9.0',
    themes: ['gruvbox', 'github', 'dracula', 'nord', 'solarized', 'catppuccin'],
    a11y: { aa: true, rtl: true },
  };
</script>

<section id="utilities" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Utilities</h2>
  <p class="mt-1 text-xs text-ink-soft">
    A portal that leaves the parent's overflow, and a focus trap for a custom overlay.
  </p>
  <div class="mt-4 grid gap-6 md:grid-cols-2">
    <div>
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Portal</p>
      <div id="portal-destination" class="mt-2 min-h-16 rounded-ui border border-dashed border-line p-4"></div>
      <Portal target="#portal-destination">
        <span class="block text-xs leading-relaxed text-ink-soft"
          >This sentence was portaled into the box above, outside this layout flow.</span
        >
      </Portal>
    </div>
    <div>
      <p class="text-whisper uppercase tracking-widest text-ink-faint">Focus trap</p>
      <Button variant="secondary" size="sm" class="mt-2" on:click={() => (trapActive = !trapActive)}>
        {trapActive ? 'Release focus' : 'Trap focus'}
      </Button>
      <FocusTrap active={trapActive} class="mt-3 rounded-ui border border-line p-3">
        <div class="flex flex-wrap gap-2">
          <Button size="sm">First</Button>
          <Button size="sm" variant="secondary">Second</Button>
        </div>
      </FocusTrap>
    </div>
  </div>

  <div class="mt-10 grid gap-8 md:grid-cols-2">
    <div class="space-y-4">
      <p class="text-whisper uppercase tracking-widest text-ink-faint">StatusDot, ReadingProgress &amp; BackToTop</p>
      <div class="flex flex-wrap items-center gap-4 text-xs text-ink-soft">
        <span class="inline-flex items-center gap-2"><StatusDot status="online" pulse /> Online</span>
        <span class="inline-flex items-center gap-2"><StatusDot status="away" /> Away</span>
        <span class="inline-flex items-center gap-2"><StatusDot status="busy" /> Busy</span>
        <span class="inline-flex items-center gap-2"><StatusDot status="offline" /> Offline</span>
      </div>
      <ReadingProgress fixed={false} />
      <div class="flex items-center gap-3">
        <BackToTop fixed={false} />
        <span class="text-xs text-ink-faint">Inline preview (floats at bottom-end when fixed)</span>
      </div>
    </div>

    <div>
      <p class="mb-2 text-whisper uppercase tracking-widest text-ink-faint">JsonViewer</p>
      <JsonViewer data={sampleJson} name="config" />
    </div>
  </div>

  <div class="mt-10 grid gap-8 md:grid-cols-2">
    <div>
      <p class="mb-2 text-whisper uppercase tracking-widest text-ink-faint">ImageCompare</p>
      <ImageCompare
        beforeSrc={photo('moss-rings.jpg')}
        afterSrc={photo('dusk-spiral.jpg')}
        beforeAlt="Moss rings"
        afterAlt="Dusk spiral"
      />
    </div>
    <div class="min-w-0">
      <p class="mb-2 text-whisper uppercase tracking-widest text-ink-faint">Marquee</p>
      <div class="rounded-ui border border-line bg-surface py-4">
        <Marquee duration={18}>
          <span class="text-xs font-bold uppercase tracking-widest text-ink">Gruvbox</span>
          <span class="text-xs font-bold uppercase tracking-widest text-ink-soft">GitHub</span>
          <span class="text-xs font-bold uppercase tracking-widest text-ink">Dracula</span>
          <span class="text-xs font-bold uppercase tracking-widest text-ink-soft">Nord</span>
          <span class="text-xs font-bold uppercase tracking-widest text-ink">Solarized</span>
          <span class="text-xs font-bold uppercase tracking-widest text-ink-soft">Catppuccin</span>
        </Marquee>
      </div>
    </div>
  </div>

  <div class="mt-10 grid gap-8 md:grid-cols-3">
    <div>
      <p class="mb-2 text-whisper uppercase tracking-widest text-ink-faint">AspectRatio (16:9)</p>
      <AspectRatio ratio={16 / 9} class="rounded-ui border border-line bg-surface">
        <div class="flex h-full items-center justify-center text-xs text-ink-soft">16 : 9 container</div>
      </AspectRatio>
    </div>
    <div>
      <SignaturePad label="SignaturePad" height={128} />
    </div>
    <div>
      <p class="mb-2 text-whisper uppercase tracking-widest text-ink-faint">Watermark</p>
      <Watermark text="DRAFT" class="rounded-ui border border-line bg-surface p-5">
        <p class="text-sm font-bold text-ink">Release notes</p>
        <p class="mt-1 text-xs leading-relaxed text-ink-soft">
          Internal preview document with a subtle diagonal watermark layered above the content.
        </p>
      </Watermark>
    </div>
  </div>
</section>

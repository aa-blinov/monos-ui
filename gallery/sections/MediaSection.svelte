<script>
  import { AudioPlayer, Kbd, VideoPlayer } from '../../src/index.js';

  // The clip, the tones and the captions are made for the gallery with ffmpeg:
  // original content, no licence to carry.
  const base = import.meta.env.BASE_URL;
</script>

<section id="media" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Audio and video</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    Players drawn in the theme instead of the browser's controls. Focus one and the shortcuts people know work:
    <Kbd>Space</Kbd> or <Kbd>K</Kbd>, the arrows, <Kbd>J</Kbd>
    <Kbd>L</Kbd>, <Kbd>M</Kbd>, and for video
    <Kbd>F</Kbd> and <Kbd>C</Kbd>.
  </p>
  <div class="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <VideoPlayer
      label="Gallery loop"
      src="{base}media/desk.mp4"
      poster="{base}media/desk-poster.jpg"
      tracks={[{ src: `${base}media/desk.en.vtt`, srclang: 'en', label: 'English' }]}
    />
    <div class="space-y-4">
      <AudioPlayer src="{base}media/tones.m4a" title="Voice memo, kitchen garden" subtitle="Recorded 28 Nov, 0:20" />
      <AudioPlayer src="{base}media/missing.m4a" title="A file that is gone" subtitle="Shows the error state" />
    </div>
  </div>
</section>

<script>
  import { DeviceFrame, SegmentedControl, profileNames, profiles } from '../../src/index.js';
  import ProfileDemo from '../ProfileDemo.svelte';

  const KEY = 'monos-ui-gallery-profile';

  function saved() {
    try {
      const value = localStorage.getItem(KEY);
      return profileNames.includes(value) ? value : 'iphone';
    } catch {
      return 'iphone';
    }
  }

  let profile = saved();

  $: try {
    localStorage.setItem(KEY, profile);
  } catch {
    // A blocked store only loses the memory of the choice.
  }

  $: spec = profiles[profile];
  const options = profileNames.map((id) => ({ value: id, label: profiles[id].name }));
</script>

<section id="profiles" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Device profiles</h2>
  <p class="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
    Six profiles: desktop, laptop, tablet, iPhone, Android and watch. The two phones differ in the way their platforms
    do: iOS centres the title over a 44px bar and keeps small tab labels, Android start-aligns it over a 56px bar, marks
    the current tab with a pill and rounds the action. Put <code class="font-mono text-xs">data-profile</code> on an app
    root and the bars, rows and touch targets take that device's size;
    <code class="font-mono text-xs">DeviceFrame</code> shows a layout at the real screen size, scaled to fit.
  </p>

  <div class="mt-5 overflow-x-auto">
    <SegmentedControl label="Profile" bind:value={profile} {options} />
  </div>

  <div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
    <div class="min-w-0">
      <DeviceFrame {profile}>
        <ProfileDemo {profile} />
      </DeviceFrame>
    </div>
    <div class="space-y-4 text-sm lg:pt-2">
      <dl class="space-y-4">
        <div>
          <dt class="text-whisper uppercase tracking-widest text-ink-faint">Screen</dt>
          <dd class="mt-1">{spec.width} x {spec.height} px</dd>
        </div>
        <div>
          <dt class="text-whisper uppercase tracking-widest text-ink-faint">Input</dt>
          <dd class="mt-1">{spec.input}</dd>
        </div>
        <div>
          <dt class="text-whisper uppercase tracking-widest text-ink-faint">Bar height</dt>
          <dd class="mt-1">{spec.bar}</dd>
        </div>
        <div>
          <dt class="text-whisper uppercase tracking-widest text-ink-faint">Touch target</dt>
          <dd class="mt-1">{spec.touch}</dd>
        </div>
        <div>
          <dt class="text-whisper uppercase tracking-widest text-ink-faint">Safe area</dt>
          <dd class="mt-1">top {spec.safe.top}, bottom {spec.safe.bottom}</dd>
        </div>
      </dl>
      <!-- A block that scrolls sideways must take keyboard focus (WCAG 2.1.1). -->
      <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
      <pre
        dir="ltr"
        tabindex="0"
        aria-label="Markup for the {profile} profile"
        class="overflow-x-auto rounded-ui border border-line bg-surface p-3 font-mono text-xs"><code
          >&lt;div data-profile="{profile}"&gt;
  ...
&lt;/div&gt;</code
        ></pre>
    </div>
  </div>
</section>

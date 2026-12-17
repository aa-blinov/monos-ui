<script>
  /**
   * A continuous horizontal marquee strip that pauses on hover and stops under
   * `prefers-reduced-motion`. Pass items through the default slot.
   */
  export let duration = 24;
  export let reverse = false;
  export let pauseOnHover = true;

  let className = '';
  export { className as class };
</script>

<div
  class="ui-marquee group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] {className}"
  style="--ui-marquee-duration: {duration}s;"
>
  <div
    class="ui-marquee-track flex shrink-0 items-center gap-8 pe-8 {reverse ? 'ui-marquee-reverse' : ''} {pauseOnHover
      ? 'group-hover:[animation-play-state:paused]'
      : ''}"
  >
    <slot />
  </div>
  <div
    aria-hidden="true"
    class="ui-marquee-track flex shrink-0 items-center gap-8 pe-8 {reverse ? 'ui-marquee-reverse' : ''} {pauseOnHover
      ? 'group-hover:[animation-play-state:paused]'
      : ''}"
  >
    <slot />
  </div>
</div>

<style>
  .ui-marquee-track {
    animation: ui-marquee var(--ui-marquee-duration, 24s) linear infinite;
  }
  .ui-marquee-reverse {
    animation-direction: reverse;
  }
  @keyframes ui-marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-100%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ui-marquee-track {
      animation: none;
    }
  }
</style>

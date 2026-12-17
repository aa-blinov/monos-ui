<script>
  /**
   * A compact presence/status dot with an optional soft pulse.
   *
   * status: online | busy | away | offline
   * size:   sm | md | lg
   */
  export let status = 'online';
  export let size = 'md';
  export let pulse = false;
  export let label = '';

  let className = '';
  export { className as class };

  const tones = {
    online: 'bg-success',
    busy: 'bg-danger',
    away: 'bg-warning',
    offline: 'bg-ink-muted',
  };

  const sizes = {
    sm: 'h-2 w-2',
    md: 'h-2.5 w-2.5',
    lg: 'h-3 w-3',
  };
</script>

<span
  class="relative inline-flex shrink-0 items-center justify-center {sizes[size] || sizes.md} {className}"
  role={label ? 'status' : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : 'true'}
>
  {#if pulse && status !== 'offline'}
    <span
      class="absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 motion-reduce:hidden {tones[
        status
      ] || tones.online}"
    ></span>
  {/if}
  <span class="relative inline-flex h-full w-full rounded-full {tones[status] || tones.online}"></span>
</span>

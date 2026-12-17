<script>
  export let index = 1;
  export let id = '';
  export let name = '';
  export let hint = '';
</script>

<div {id} class="{index === 1 ? 'mt-8' : 'mt-24'} scroll-mt-20">
  <div class="mb-4 h-0.5 w-8 rounded-full bg-accent" aria-hidden="true"></div>
  <p class="text-whisper uppercase tracking-widest text-ink-faint">Part {index}</p>
  <h2 class="mt-1 text-2xl font-bold tracking-tight">{name}</h2>
  {#if hint}
    <p class="mt-1 max-w-xl text-sm leading-relaxed text-ink-soft">{hint}</p>
  {/if}
</div>

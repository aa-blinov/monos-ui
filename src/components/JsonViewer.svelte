<script>
  /**
   * A collapsible JSON tree viewer for logs, settings and developer panels.
   */
  export let data = null;
  export let name = '';
  export let open = true;
  export let depth = 0;

  let className = '';
  export { className as class };

  $: isArray = Array.isArray(data);
  $: isObject = data !== null && typeof data === 'object';
  $: entries = isObject ? Object.entries(data) : [];
  $: summary = isArray ? `Array(${entries.length})` : `Object(${entries.length})`;
</script>

<div
  dir="ltr"
  class="font-mono text-xs leading-relaxed text-ink {depth === 0
    ? `rounded-ui border border-line bg-surface p-3 ${className}`
    : ''}"
>
  {#if isObject}
    <details bind:open class="group">
      <summary
        class="cursor-pointer list-none select-none py-0.5 text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden"
      >
        <span class="inline-block w-3 text-ink-faint">{open ? '-' : '+'}</span>
        {#if name}<span class="font-semibold text-ink">{name}</span><span class="text-ink-faint">: </span>{/if}
        <span class="text-ink-faint">{summary}</span>
      </summary>
      <div class="ms-3 border-s border-line ps-3">
        {#each entries as [key, val] (key)}
          <svelte:self data={val} name={isArray ? `[${key}]` : key} depth={depth + 1} open={depth < 1} />
        {/each}
      </div>
    </details>
  {:else}
    <div class="py-0.5">
      {#if name}<span class="font-semibold text-ink">{name}</span><span class="text-ink-faint">: </span>{/if}
      {#if typeof data === 'string'}
        <span class="text-success-text">"{data}"</span>
      {:else if typeof data === 'number'}
        <span class="text-accent-text">{data}</span>
      {:else if typeof data === 'boolean'}
        <span class="text-warning-text">{String(data)}</span>
      {:else}
        <span class="text-ink-faint">{String(data)}</span>
      {/if}
    </div>
  {/if}
</div>

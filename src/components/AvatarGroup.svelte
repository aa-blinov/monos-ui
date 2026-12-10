<script>
  /**
   * People on a document, a card or a call, as overlapping avatars. `people` is
   * `{ name, src?, alt?, status? }[]`; past `max`, the rest fold into a "+N"
   * button that opens a list of them. Each avatar overlaps the one before it on
   * the start side, so the stack mirrors in right-to-left text.
   *
   * The group has one name, said once: "5 people: Ada Lovelace, Grace Hopper
   * and 3 more" by default, or the host's `label`. The avatars themselves are
   * hidden from assistive tech, so the names are not read twice. The overflow
   * button is named by `moreLabel(count)` and its list gives each status in
   * words from `statusLabels`, never as a dot alone.
   *
   * size: xs | sm | md | lg
   */
  import Avatar from './Avatar.svelte';
  import Popover from './Popover.svelte';

  export let people = [];
  export let max = 4;
  export let size = 'sm';
  export let label = '';
  export let listLabel = 'People';
  export let moreLabel = (count) => `Show ${count} more ${count === 1 ? 'person' : 'people'}`;
  export let groupLabel = (all, rest) => {
    const names = all.slice(0, all.length - rest.length).map((person) => person.name);
    const count = `${all.length} ${all.length === 1 ? 'person' : 'people'}`;
    if (!names.length) return count;
    const shown = rest.length
      ? `${names.join(', ')} and ${rest.length} more`
      : names.length > 1
        ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
        : names[0];
    return `${count}: ${shown}`;
  };
  export let statusLabels = { online: 'Online', away: 'Away', offline: 'Offline' };

  let className = '';
  export { className as class };

  let open = false;

  $: limit = Math.max(1, Math.floor(Number(max) || 1));
  $: shown = people.length > limit ? people.slice(0, limit) : people;
  $: rest = people.length > limit ? people.slice(limit) : [];
  $: name = label || groupLabel(people, rest);

  // The step the next avatar tucks under the one before it, about a third of its width.
  const overlaps = { xs: '-ms-1.5', sm: '-ms-2', md: '-ms-3', lg: '-ms-3.5' };
  const moreSizes = {
    xs: 'h-6 min-w-6 text-whisper',
    sm: 'h-8 min-w-8 text-xs',
    md: 'h-10 min-w-10 text-xs',
    lg: 'h-12 min-w-12 text-sm',
  };
</script>

<div role="group" aria-label={name} class="inline-flex items-center {className}">
  <span class="inline-flex items-center" aria-hidden="true">
    {#each shown as person, index (index)}
      <!-- Each avatar lies over the next one, so its status dot on the end side stays in sight. -->
      <span
        class="relative inline-flex rounded-full {index ? overlaps[size] || overlaps.sm : ''}"
        style="z-index: {shown.length - index}"
      >
        <Avatar
          src={person.src}
          alt={person.alt || person.name}
          name={person.name}
          status={person.status}
          {size}
          class="rounded-full ring-2 ring-canvas"
        />
      </span>
    {/each}
  </span>
  {#if rest.length}
    <Popover bind:open label={listLabel} width="md" align="end" focusOnOpen class={overlaps[size] || overlaps.sm}>
      <svelte:fragment slot="trigger" let:toggle let:triggerProps>
        <!-- On the surface, not surface-2: the count is text, and ink on surface-2
             sits right at 4.5:1 in Solarized dark. -->
        <button
          type="button"
          {...triggerProps}
          aria-label={moreLabel(rest.length)}
          class="inline-flex items-center justify-center rounded-full border border-line-control bg-surface px-1.5 font-bold tabular-nums text-ink ring-2 ring-canvas outline-none transition-colors duration-fast hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {moreSizes[
            size
          ] || moreSizes.sm}"
          on:click={toggle}
        >
          <!-- Isolated, so right-to-left text does not move the plus to the end. -->
          <bdi aria-hidden="true">+{rest.length}</bdi>
        </button>
      </svelte:fragment>
      <ul class="-my-1 max-h-72 space-y-1 overflow-y-auto" aria-label={listLabel}>
        {#each rest as person, index (index)}
          <li class="flex min-w-0 items-center gap-3 py-1">
            <!-- The name is written beside it, so the picture is not read as well. -->
            <span class="inline-flex" aria-hidden="true">
              <Avatar
                src={person.src}
                alt={person.alt || person.name}
                name={person.name}
                status={person.status}
                size="sm"
              />
            </span>
            <span class="min-w-0 flex-1 truncate text-sm text-ink" dir="auto">{person.name}</span>
            {#if person.status && statusLabels[person.status]}
              <span class="shrink-0 text-xs text-ink-faint">{statusLabels[person.status]}</span>
            {/if}
          </li>
        {/each}
      </ul>
    </Popover>
  {/if}
</div>

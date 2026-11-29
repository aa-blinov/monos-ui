<script context="module">
  const DEFAULT_LABELS = {
    added: 'added',
    removed: 'removed',
    oldLine: 'Old line',
    newLine: 'New line',
    change: 'Change',
    text: 'Text',
    summary: (added, removed) => `${added} added, ${removed} removed`,
    unchanged: (count) => `${count} unchanged ${count === 1 ? 'line' : 'lines'}`,
    noChanges: 'No changes',
  };
</script>

<script>
  /**
   * The difference between two texts, line by line: `before` and `after` in,
   * removed and added lines out, with the old and new line numbers.
   *
   * mode: unified | split
   *
   * Unified lists one column with removals before additions; split puts the
   * old text beside the new one, a removal facing the addition that replaced
   * it. A changed line carries a + or - mark and a visually hidden word
   * ("added", "removed"), so the change is never colour alone.
   *
   * `context` folds unchanged runs, keeping that many lines around each change
   * behind a button that says how many are hidden; null shows every line. The
   * text is code-like and stays left to right in every language; long lines
   * scroll inside the box. `label` names the region and `beforeLabel` and
   * `afterLabel` head the split columns.
   *
   * `labels`: added, removed, oldLine, newLine, change, text, noChanges, and
   * the functions summary(added, removed) and unchanged(count).
   */
  import { diffLines, diffStats, foldUnchanged, pairLines } from '../diff.js';

  export let before = '';
  export let after = '';
  export let mode = 'unified';
  export let context = 3;
  export let label = 'Changes';
  export let beforeLabel = 'Before';
  export let afterLabel = 'After';
  export let wrap = false;
  export let labels = {};

  let className = '';
  export { className as class };

  $: text = { ...DEFAULT_LABELS, ...labels };

  let opened = new Set();
  $: lines = diffLines(before, after);
  $: stats = diffStats(lines);
  $: shown = foldUnchanged(lines, context, opened);
  $: rows = mode === 'split' ? pairLines(shown) : [];

  function open(id) {
    opened.add(id);
    opened = opened;
  }

  const mark = { add: '+', remove: '-', equal: '' };
  // A tenth of the signal: at 14% the ink on a removed line fell under 4.5:1 in Solarized light.
  const tint = {
    add: 'bg-[color-mix(in_srgb,var(--ui-success)_10%,transparent)]',
    remove: 'bg-[color-mix(in_srgb,var(--ui-danger)_10%,transparent)]',
    equal: '',
  };
  const markTone = { add: 'text-success-text', remove: 'text-danger-text', equal: '' };
  const cell = 'whitespace-pre px-2 align-top font-mono text-xs leading-relaxed';
  const number = 'select-none px-2 text-end align-top font-mono text-xs leading-relaxed text-ink-faint tabular-nums';
</script>

<figure class="m-0 min-w-0 overflow-hidden rounded-ui border border-line bg-surface {className}">
  <figcaption class="flex min-h-9 flex-wrap items-center justify-between gap-x-3 border-b border-line px-3 py-1.5">
    <span class="text-whisper uppercase tracking-widest text-ink-faint">{label}</span>
    <span class="text-xs tabular-nums" dir="ltr">
      {#if stats.added || stats.removed}
        <span class="sr-only">{text.summary(stats.added, stats.removed)}</span>
        <span aria-hidden="true"
          ><span class="text-success-text">+{stats.added}</span>
          <span class="text-danger-text">-{stats.removed}</span></span
        >
      {:else}
        <span class="text-ink-faint">{text.noChanges}</span>
      {/if}
    </span>
  </figcaption>
  <!-- The box scrolls sideways for long lines, so it takes focus for the keyboard. -->
  <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
  <div
    dir="ltr"
    role="region"
    aria-label={label}
    tabindex="0"
    class="overflow-auto outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
  >
    <table class="min-w-full border-collapse {wrap ? 'table-fixed w-full' : 'w-max'}">
      {#if mode === 'split'}
        <thead class="text-whisper uppercase tracking-widest text-ink-faint">
          <tr class="border-b border-line">
            <th scope="col" class="px-2 py-1 font-normal"><span class="sr-only">{text.oldLine}</span></th>
            <th scope="col" class="px-2 py-1 text-start font-normal">{beforeLabel}</th>
            <th scope="col" class="border-s border-line px-2 py-1 font-normal"
              ><span class="sr-only">{text.newLine}</span></th
            >
            <th scope="col" class="px-2 py-1 text-start font-normal">{afterLabel}</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row, index (row.skip ? row.skip.id : index)}
            {#if row.skip}
              <tr>
                <td colspan="4" class="border-y border-line bg-canvas p-0">
                  <button
                    type="button"
                    class="w-full px-3 py-1 text-start font-mono text-xs text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
                    on:click={() => open(row.skip.id)}>{text.unchanged(row.skip.lines.length)}</button
                  >
                </td>
              </tr>
            {:else}
              <tr>
                <td class="{number} {row.left ? tint[row.left.type] : ''}">{row.left?.old ?? ''}</td>
                <td class="{cell} {row.left ? tint[row.left.type] : ''} {wrap ? 'whitespace-pre-wrap break-all' : ''}"
                  ><span
                    class="inline-block w-3 select-none {row.left ? markTone[row.left.type] : ''}"
                    aria-hidden="true">{row.left ? mark[row.left.type] : ''}</span
                  >{#if row.left && row.left.type !== 'equal'}<span class="sr-only"
                      >{text[row.left.type === 'add' ? 'added' : 'removed']}:
                    </span>{/if}{row.left?.text ?? ''}</td
                >
                <td class="border-s border-line {number} {row.right ? tint[row.right.type] : ''}"
                  >{row.right?.new ?? ''}</td
                >
                <td class="{cell} {row.right ? tint[row.right.type] : ''} {wrap ? 'whitespace-pre-wrap break-all' : ''}"
                  ><span
                    class="inline-block w-3 select-none {row.right ? markTone[row.right.type] : ''}"
                    aria-hidden="true">{row.right ? mark[row.right.type] : ''}</span
                  >{#if row.right && row.right.type !== 'equal'}<span class="sr-only"
                      >{text[row.right.type === 'add' ? 'added' : 'removed']}:
                    </span>{/if}{row.right?.text ?? ''}</td
                >
              </tr>
            {/if}
          {/each}
        </tbody>
      {:else}
        <thead class="sr-only">
          <tr>
            <th scope="col">{text.oldLine}</th>
            <th scope="col">{text.newLine}</th>
            <th scope="col">{text.change}</th>
            <th scope="col">{text.text}</th>
          </tr>
        </thead>
        <tbody>
          {#each shown as line, index (line.type === 'skip' ? line.id : index)}
            {#if line.type === 'skip'}
              <tr>
                <td colspan="4" class="border-y border-line bg-canvas p-0">
                  <button
                    type="button"
                    class="w-full px-3 py-1 text-start font-mono text-xs text-ink-soft transition-colors duration-fast hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
                    on:click={() => open(line.id)}>{text.unchanged(line.lines.length)}</button
                  >
                </td>
              </tr>
            {:else}
              <tr class={tint[line.type]}>
                <td class={number}>{line.old ?? ''}</td>
                <td class={number}>{line.new ?? ''}</td>
                <td class="{cell} w-4 px-1 text-center {markTone[line.type]}"
                  ><span aria-hidden="true">{mark[line.type]}</span>{#if line.type !== 'equal'}<span class="sr-only"
                      >{text[line.type === 'add' ? 'added' : 'removed']}</span
                    >{/if}</td
                >
                <td class="{cell} pe-4 text-ink {wrap ? 'whitespace-pre-wrap break-all' : ''}">{line.text}</td>
              </tr>
            {/if}
          {/each}
        </tbody>
      {/if}
    </table>
  </div>
</figure>

<script>
  /**
   * The line under an article's title: who wrote it, when, how long it takes
   * to read, and what it is about. Every part is optional.
   *
   * `author` is `{ name, avatar?, href? }`. `published` and `updated` are
   * dates (a Date, an ISO string or a timestamp) written in `locale`; with
   * `relative` they read "3 days ago", keeping the exact date in the
   * element's title. `updated` is shown only when it differs from `published`.
   *
   * The reading time is `minutes`, or is counted from `text` or `words` at
   * `wordsPerMinute`. `tags` are strings or `{ label, href }`; a tag with a
   * link is a link. Labels are props: `updatedLabel`, `readingLabel(n)` and
   * `tagsLabel`, the name of the tag list.
   */
  import Avatar from './Avatar.svelte';
  import RelativeTime from './RelativeTime.svelte';

  export let author = null;
  export let published = null;
  export let updated = null;
  export let locale = undefined;
  export let relative = false;
  export let minutes = null;
  export let words = null;
  export let text = '';
  export let wordsPerMinute = 230;
  export let tags = [];
  export let updatedLabel = 'Updated';
  export let readingLabel = (n) => `${n} min read`;
  export let tagsLabel = 'Tags';

  let className = '';
  export { className as class };

  const toDate = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  $: dateText = (() => {
    let format;
    try {
      format = new Intl.DateTimeFormat(locale, { dateStyle: 'long' });
    } catch {
      format = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });
    }
    return (date) => format.format(date);
  })();

  $: publishedDate = toDate(published);
  $: updatedDate = toDate(updated);
  $: showUpdated = updatedDate && (!publishedDate || updatedDate.toDateString() !== publishedDate.toDateString());

  $: count =
    Number.isFinite(Number(words)) && words !== null
      ? Number(words)
      : String(text || '')
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;
  $: reading =
    minutes !== null && minutes !== undefined && Number.isFinite(Number(minutes))
      ? Math.max(1, Math.round(Number(minutes)))
      : count > 0
        ? Math.max(1, Math.ceil(count / Math.max(1, Number(wordsPerMinute) || 230)))
        : null;

  $: tagList = (tags || []).map((tag) => (typeof tag === 'string' ? { label: tag } : tag)).filter((tag) => tag?.label);
</script>

<div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink-soft {className}">
  {#if author?.name}
    <span class="inline-flex min-w-0 items-center gap-2">
      <!-- The name is written beside it, so the picture is not read out a second time. -->
      <span class="inline-flex" aria-hidden="true"
        ><Avatar name={author.name} src={author.avatar || ''} size="sm" /></span
      >
      {#if author.href}
        <a
          href={author.href}
          rel="author"
          class="truncate font-bold text-ink underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
          >{author.name}</a
        >
      {:else}
        <span class="truncate font-bold text-ink">{author.name}</span>
      {/if}
    </span>
  {/if}

  {#if publishedDate}
    <span class="ui-meta-part">
      {#if relative}
        <RelativeTime date={publishedDate} {locale} />
      {:else}
        <time datetime={publishedDate.toISOString()} dir="auto">{dateText(publishedDate)}</time>
      {/if}
    </span>
  {/if}

  {#if showUpdated}
    <span class="ui-meta-part">
      <span>{`${updatedLabel} `}</span>
      {#if relative}
        <RelativeTime date={updatedDate} {locale} />
      {:else}
        <time datetime={updatedDate.toISOString()} dir="auto">{dateText(updatedDate)}</time>
      {/if}
    </span>
  {/if}

  {#if reading}
    <span class="ui-meta-part"><bdi>{readingLabel(reading)}</bdi></span>
  {/if}

  {#if tagList.length}
    <!-- Tags take their own row: a separator dot at the start of a wrapped line reads as a stray mark. -->
    <ul class="flex basis-full flex-wrap items-center gap-1.5" aria-label={tagsLabel}>
      {#each tagList as tag, index (index)}
        <li>
          {#if tag.href}
            <a
              href={tag.href}
              class="inline-flex rounded-ui border border-line px-2 py-0.5 text-ink-soft transition-colors duration-fast hover:border-line-strong hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
              >{tag.label}</a
            >
          {:else}
            <span class="inline-flex rounded-ui border border-line px-2 py-0.5">{tag.label}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  /* A dot between the parts that follow the author; it is decoration, so it
     is drawn rather than written, and the reading order needs no separator. */
  .ui-meta-part:not(:first-child)::before {
    content: '';
    display: inline-block;
    width: 3px;
    height: 3px;
    margin-inline-end: 0.75rem;
    border-radius: 9999px;
    background: var(--ui-ink-muted);
    vertical-align: middle;
  }
</style>

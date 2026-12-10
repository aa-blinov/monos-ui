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

  const pad = (n) => String(n).padStart(2, '0');

  // A bare `YYYY-MM-DD` is a day on the calendar, not a moment. JavaScript
  // reads it as midnight in UTC, which west of Greenwich is the evening
  // before, so it is kept as a day and written in UTC. Anything else is a
  // moment, written in the reader's time zone.
  const toMoment = (value) => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const date = new Date(`${value}T00:00:00Z`);
      // February 30 rolls over into March; a day that does not exist is no date.
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
      const [y, m, d] = value.split('-').map(Number);
      return { date, calendar: true, attr: value, day: value, local: new Date(y, m - 1, d) };
    }
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { date, calendar: false, attr: date.toISOString(), day, local: date };
  };

  const formatter = (lang, options) => {
    try {
      return new Intl.DateTimeFormat(lang, options);
    } catch {
      return new Intl.DateTimeFormat(undefined, options);
    }
  };

  $: dateText = (() => {
    const moment = formatter(locale, { dateStyle: 'long' });
    const calendar = formatter(locale, { dateStyle: 'long', timeZone: 'UTC' });
    return (value) => (value.calendar ? calendar : moment).format(value.date);
  })();

  $: publishedDate = toMoment(published);
  $: updatedDate = toMoment(updated);
  $: showUpdated = updatedDate && (!publishedDate || updatedDate.day !== publishedDate.day);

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
          dir="auto">{author.name}</a
        >
      {:else}
        <span class="truncate font-bold text-ink" dir="auto">{author.name}</span>
      {/if}
    </span>
  {/if}

  {#if publishedDate}
    <span class="ui-meta-part">
      {#if relative}
        <RelativeTime date={publishedDate.local} {locale} />
      {:else}
        <time datetime={publishedDate.attr} dir="auto">{dateText(publishedDate)}</time>
      {/if}
    </span>
  {/if}

  {#if showUpdated}
    <span class="ui-meta-part">
      <span>{`${updatedLabel} `}</span>
      {#if relative}
        <RelativeTime date={updatedDate.local} {locale} />
      {:else}
        <time datetime={updatedDate.attr} dir="auto">{dateText(updatedDate)}</time>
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

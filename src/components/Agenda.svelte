<script>
  /**
   * Events as a list grouped by day: what is on, in order. Events are
   * `{ id, title, start, end?, allDay?, tone?, description? }`, with `start` and
   * `end` as ISO dates or local date-times; an event is listed under the day it
   * starts. All-day events come first in their day, then the rest by time.
   *
   * Day headings come from `Intl` in `locale`, and today's heading carries
   * `todayLabel` as a word, so it is not marked by colour alone. With
   * `showEmptyDays`, every day from `from` to `to` is listed and an empty one
   * says `emptyDayLabel`; otherwise only days with events appear, limited to
   * `from`..`to` when they are set.
   *
   * tone: neutral | accent | success | warning | danger
   *
   * `tone` colours a bar beside the event, and a toned event says its
   * `toneLabels` word, as Timeline does. Each event is a button that dispatches
   * `select` with the event; the `event` slot replaces its body and receives
   * `event`, `time` (the text shown) and `day`. `headingLevel` sets the day
   * headings' level so the list fits the page's outline.
   */
  import { createEventDispatcher } from 'svelte';
  import { dateFormat, dateRange, parseMoment, toIsoDate } from '../schedule.js';

  export let events = [];
  export let from = '';
  export let to = '';
  export let showEmptyDays = false;
  export let today = '';
  export let locale = undefined;
  export let label = 'Agenda';
  export let headingLevel = 3;
  export let todayLabel = 'Today';
  export let allDayLabel = 'All day';
  export let emptyLabel = 'Nothing scheduled';
  export let emptyDayLabel = 'Nothing scheduled';
  export let toneLabels = { neutral: '', accent: '', success: 'Done', warning: 'Warning', danger: 'Problem' };

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const bars = {
    neutral: 'bg-ink-muted',
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };

  $: todayIso = today || toIsoDate(new Date());
  $: dayName = dateFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  $: timeName = dateFormat(locale, { hour: 'numeric', minute: '2-digit' });
  $: level = Math.min(6, Math.max(2, Number(headingLevel) || 3));

  $: parsed = events
    .map((event) => ({ event, start: parseMoment(event.start), end: parseMoment(event.end) }))
    .filter((entry) => entry.start)
    .map((entry) => ({ ...entry, day: toIsoDate(entry.start) }))
    .filter((entry) => (!from || entry.day >= from) && (!to || entry.day <= to))
    .sort((a, b) => Number(!a.event.allDay) - Number(!b.event.allDay) || a.start - b.start);

  $: days = (() => {
    const byDay = new Map();
    for (const entry of parsed) {
      if (!byDay.has(entry.day)) byDay.set(entry.day, []);
      byDay.get(entry.day).push(entry);
    }
    const keys = showEmptyDays && from && to ? dateRange(from, to) : [...byDay.keys()].sort();
    return keys.map((day) => ({ day, entries: byDay.get(day) || [] }));
  })();

  // Reactive, not a plain function: the markup calls it, and a plain function
  // hides what it reads, so a new locale or label would leave the old text.
  $: timeText = (entry) => {
    if (entry.event.allDay) return allDayLabel;
    const start = timeName.format(entry.start);
    return entry.end && entry.end > entry.start ? `${start} – ${timeName.format(entry.end)}` : start;
  };
</script>

<section class="min-w-0 {className}" aria-label={label}>
  {#if !days.length}
    <p class="rounded-ui border border-dashed border-line px-4 py-6 text-center text-xs text-ink-faint">{emptyLabel}</p>
  {:else}
    <ol class="space-y-5">
      {#each days as { day, entries } (day)}
        <li>
          <svelte:element
            this={`h${level}`}
            class="flex items-baseline gap-2 border-b border-line pb-1.5 text-xs font-bold uppercase tracking-widest {day ===
            todayIso
              ? 'text-ink'
              : 'text-ink-soft'}"
          >
            <span>{dayName.format(parseMoment(day))}</span>
            {#if day === todayIso}
              <span class="rounded-ui bg-ink px-1.5 py-px text-whisper tracking-wider text-canvas">{todayLabel}</span>
            {/if}
          </svelte:element>
          {#if entries.length}
            <ul class="mt-1">
              {#each entries as entry (entry.event.id ?? entry)}
                <li>
                  <button
                    type="button"
                    class="flex w-full min-w-0 items-start gap-3 rounded-ui px-2 py-2 text-start transition-colors duration-fast hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    on:click={() => dispatch('select', entry.event)}
                  >
                    <span
                      class="mt-0.5 h-4 w-1 shrink-0 rounded-full {bars[entry.event.tone] ||
                        bars.neutral} forced-colors:bg-[CanvasText]"
                      aria-hidden="true"
                    ></span>
                    <slot name="event" event={entry.event} time={timeText(entry)} {day}>
                      <span class="w-24 shrink-0 text-xs tabular-nums text-ink-soft">{timeText(entry)}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block text-sm text-ink">
                          {#if toneLabels[entry.event.tone]}<span class="text-ink-soft"
                              >{toneLabels[entry.event.tone]}:
                            </span>{/if}{entry.event.title}
                        </span>
                        {#if entry.event.description}
                          <span class="mt-0.5 block text-xs text-ink-soft">{entry.event.description}</span>
                        {/if}
                      </span>
                    </slot>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="px-2 py-2 text-xs text-ink-faint">{emptyDayLabel}</p>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</section>

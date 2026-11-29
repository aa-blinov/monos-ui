<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Choose a free time: days side by side (stacked on a narrow screen), each
   * with its slots. `slots` is `{ start, end?, available }[]` with local
   * date-times; `days` (ISO dates) fixes which days show, so a day with no
   * free time still appears and says `emptyDayLabel`; without it the days come
   * from the slots. `value` is the chosen slot's `start` and is bindable.
   *
   * It is a WAI-ARIA radio group with one stop for the keyboard. Up and Down
   * move within a day, Left and Right to the same row of the next day in the
   * reading direction, Home and End to the first and last free slot; moving
   * also chooses, as radios do. A taken slot cannot be chosen, is skipped by
   * the arrows and says `takenLabel`, so it is not marked by colour alone.
   *
   * With `name`, a hidden input sends the chosen start with a form. Event:
   * `change` with the slot.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { logicalKey } from '../floating.js';
  import { dateFormat, parseMoment, toIsoDate } from '../schedule.js';

  export let slots = [];
  export let days = null;
  export let value = '';
  export let label = '';
  export let name = '';
  export let locale = undefined;
  export let disabled = false;
  export let takenLabel = 'taken';
  export let emptyDayLabel = 'No times';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  let root;

  $: dayName = dateFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  $: timeName = dateFormat(locale, { hour: 'numeric', minute: '2-digit' });

  $: columns = (() => {
    const byDay = new Map();
    for (const slot of slots) {
      const start = parseMoment(slot.start);
      if (!start) continue;
      const day = toIsoDate(start);
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push({ slot, start });
    }
    const keys = Array.isArray(days) ? days : [...byDay.keys()].sort();
    return keys.map((day) => ({
      day,
      items: (byDay.get(day) || []).sort((a, b) => a.start - b.start),
    }));
  })();

  $: free = columns.flatMap((column, c) =>
    column.items.map((item, r) => ({ ...item, c, r })).filter((item) => item.slot.available !== false),
  );
  // The one stop: the chosen slot, or the first free one.
  $: stop = free.find((item) => item.slot.start === value) || free[0];

  function choose(item) {
    if (disabled || !item || item.slot.available === false) return;
    const changed = value !== item.slot.start;
    value = item.slot.start;
    if (changed) dispatch('change', item.slot);
  }

  async function chooseAndFocus(item) {
    choose(item);
    await tick();
    root?.querySelector(`[data-slot="${item.c}-${item.r}"]`)?.focus();
  }

  function onKeydown(event, item) {
    const key = logicalKey(event);
    let next = null;
    const sameDay = free.filter((other) => other.c === item.c);
    const index = sameDay.indexOf(item);
    if (key === 'ArrowDown') next = sameDay[index + 1];
    else if (key === 'ArrowUp') next = sameDay[index - 1];
    else if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const direction = key === 'ArrowRight' ? 1 : -1;
      // The nearest day that has a free slot, then the slot closest to this row.
      for (let c = item.c + direction; c >= 0 && c < columns.length && !next; c += direction) {
        const candidates = free.filter((other) => other.c === c);
        if (candidates.length) {
          next = candidates.reduce((best, other) =>
            Math.abs(other.r - item.r) < Math.abs(best.r - item.r) ? other : best,
          );
        }
      }
    } else if (key === 'Home') next = free[0];
    else if (key === 'End') next = free[free.length - 1];
    else if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      choose(item);
      return;
    }
    if (!next) {
      if (key.startsWith('Arrow') || key === 'Home' || key === 'End') event.preventDefault();
      return;
    }
    event.preventDefault();
    void chooseAndFocus(next);
  }
</script>

<div
  bind:this={root}
  role="radiogroup"
  aria-label={label || undefined}
  aria-disabled={disabled ? 'true' : undefined}
  class="grid min-w-0 gap-4 {className}"
  style="grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr))"
>
  {#each columns as column, c (column.day)}
    <div role="group" aria-labelledby="ui-slots-{uid}-{c}" class="min-w-0">
      <p id="ui-slots-{uid}-{c}" class="mb-2 text-xs font-bold text-ink">
        {parseMoment(column.day) ? dayName.format(parseMoment(column.day)) : column.day}
      </p>
      {#if column.items.length}
        <div class="flex flex-col gap-1.5">
          {#each column.items as item, r (item.slot.start)}
            {@const taken = item.slot.available === false}
            {@const chosen = value === item.slot.start}
            <button
              type="button"
              role="radio"
              data-slot="{c}-{r}"
              aria-checked={chosen ? 'true' : 'false'}
              disabled={disabled || taken}
              tabindex={stop && stop.c === c && stop.r === r ? 0 : -1}
              class="h-9 rounded-ui border px-2 text-sm tabular-nums transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] max-sm:h-11 touch:h-11 {chosen
                ? 'border-ink bg-ink text-canvas'
                : taken
                  ? 'cursor-not-allowed border-dashed border-line text-ink-muted line-through'
                  : 'border-line-control bg-canvas text-ink hover:bg-surface'}"
              on:click={() => void chooseAndFocus({ ...item, c, r })}
              on:keydown={(event) =>
                onKeydown(
                  event,
                  free.find((other) => other.c === c && other.r === r),
                )}
            >
              {timeName.format(item.start)}{#if taken}<span class="sr-only">, {takenLabel}</span>{/if}
            </button>
          {/each}
        </div>
      {:else}
        <p class="text-xs text-ink-faint">{emptyDayLabel}</p>
      {/if}
    </div>
  {/each}
  {#if name}
    <input type="hidden" {name} value={value || ''} />
  {/if}
</div>

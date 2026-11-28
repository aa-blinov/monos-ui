<script>
  /**
   * A month grid that sits in the page: a planner, a sidebar, the inside of a
   * range picker. Dates are ISO `YYYY-MM-DD` strings and names come from `Intl`,
   * so the kit owns no date engine.
   *
   * mode: single (value is a string) | range (value is `{ start, end }`)
   *
   * `months` draws one or two months side by side (two stack on a phone).
   * `marks` is a list of ISO dates that carry a dot, such as days with notes;
   * `markLabel` is said after a marked day's name, so the dot is not only seen.
   * `isDisabled(iso)` can switch off any date beyond `min` and `max`.
   *
   * Keyboard (WAI-ARIA date grid): arrows move by day or week, Home/End to the
   * week's edges, PageUp/PageDown by month, Shift+PageUp/PageDown by year,
   * Enter or Space choose. In a range the first choice is the start, the second
   * the end; hovering between them previews the span.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import IconButton from './IconButton.svelte';
  import { logicalKey } from '../floating.js';

  export let mode = 'single';
  export let value = mode === 'range' ? { start: '', end: '' } : '';
  export let min = '';
  export let max = '';
  export let locale = undefined;
  export let firstDay = 1;
  export let months = 1;
  export let marks = [];
  export let markLabel = 'marked';
  export let startLabel = 'start of range';
  export let endLabel = 'end of range';
  export let inRangeLabel = 'in range';
  export let isDisabled = null;
  export let label = '';
  export let previousLabel = 'Previous month';
  export let nextLabel = 'Next month';
  export let month = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const pad = (number) => String(number).padStart(2, '0');
  const toIso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parseIso = (iso) => {
    const [year, mon, day] = String(iso || '')
      .split('-')
      .map(Number);
    if (!year || !mon || !day) return null;
    return new Date(year, mon - 1, day);
  };
  const addDays = (iso, days) => {
    const date = parseIso(iso);
    date.setDate(date.getDate() + days);
    return toIso(date);
  };

  let root;
  let hoverIso = '';
  let focusedIso = '';
  const today = toIso(new Date());

  $: range = mode === 'range';
  $: start = range ? value?.start || '' : '';
  $: end = range ? value?.end || '' : '';
  $: anchorIso = range ? start || today : value || today;
  $: if (!month) month = anchorIso.slice(0, 7);
  $: if (!focusedIso) focusedIso = range ? start || today : value || today;
  // The grid always keeps exactly one tab stop in the months on screen, also
  // when the host sets or binds `month` to one that does not hold it.
  $: keepStopInView(month, months);
  function keepStopInView(shownMonth, count) {
    if (!shownMonth || !focusedIso) return;
    const [year, mon] = shownMonth.split('-').map(Number);
    const lastShown = toIso(new Date(year, mon - 1 + Math.max(1, count) - 1, 1)).slice(0, 7);
    const at = focusedIso.slice(0, 7);
    if (at >= shownMonth && at <= lastShown) return;
    const day = Number(focusedIso.slice(8, 10)) || 1;
    const days = new Date(year, mon, 0).getDate();
    focusedIso = toIso(new Date(year, mon - 1, Math.min(day, days)));
  }
  $: markSet = new Set(marks);

  $: shown = Array.from({ length: Math.max(1, months) }, (_, offset) => {
    const [year, mon] = month.split('-').map(Number);
    const first = new Date(year, mon - 1 + offset, 1);
    const lead = (first.getDay() - firstDay + 7) % 7;
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, index) => {
      const day = index - lead + 1;
      if (day < 1 || day > days) return null;
      const date = new Date(first.getFullYear(), first.getMonth(), day);
      return { iso: toIso(date), day, name: new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date) };
    });
    return {
      key: toIso(first).slice(0, 7),
      title: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first),
      weeks: Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7)),
    };
  });

  $: weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((firstDay + index) % 7));
    return {
      short: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(date),
      long: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date),
    };
  });

  // While the end is still open, the span under the pointer is drawn as a preview.
  $: previewEnd = range && start && !end && hoverIso ? hoverIso : end;
  $: lo = range && start && previewEnd ? (start < previewEnd ? start : previewEnd) : start;
  $: hi = range && start && previewEnd ? (start < previewEnd ? previewEnd : start) : end;

  // Reactive, so the grid redraws when the bounds change.
  $: off = (iso) => Boolean((min && iso < min) || (max && iso > max) || isDisabled?.(iso));

  function choose(iso) {
    if (off(iso)) return;
    focusedIso = iso;
    if (!range) {
      value = iso;
      dispatch('change', value);
      return;
    }
    if (!start || end) value = { start: iso, end: '' };
    else if (iso < start) value = { start: iso, end: start };
    else value = { start, end: iso };
    hoverIso = '';
    dispatch('change', value);
  }

  function shiftMonth(delta) {
    const [year, mon] = month.split('-').map(Number);
    const next = new Date(year, mon - 1 + delta, 1);
    month = toIso(next).slice(0, 7);
    // The grid keeps exactly one tab stop, so it moves into the month on screen:
    // the same day number where it exists, the month's last day where it does not.
    const day = Number(focusedIso.slice(8, 10)) || 1;
    const days = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    focusedIso = toIso(new Date(next.getFullYear(), next.getMonth(), Math.min(day, days)));
    dispatch('month', month);
  }

  async function focusDate(iso) {
    focusedIso = iso;
    const last = shown[shown.length - 1].key;
    if (iso.slice(0, 7) < month) month = iso.slice(0, 7);
    else if (iso.slice(0, 7) > last) {
      const [year, mon] = iso.split('-').map(Number);
      month = toIso(new Date(year, mon - shown.length, 1)).slice(0, 7);
    }
    await tick();
    root?.querySelector(`[data-date="${iso}"]`)?.focus();
  }

  function onKeydown(event, iso) {
    const date = parseIso(iso);
    const weekday = (date.getDay() - firstDay + 7) % 7;
    let next = null;
    if (logicalKey(event) === 'ArrowLeft') next = addDays(iso, -1);
    else if (logicalKey(event) === 'ArrowRight') next = addDays(iso, 1);
    else if (event.key === 'ArrowUp') next = addDays(iso, -7);
    else if (event.key === 'ArrowDown') next = addDays(iso, 7);
    else if (event.key === 'Home') next = addDays(iso, -weekday);
    else if (event.key === 'End') next = addDays(iso, 6 - weekday);
    else if (event.key === 'PageUp' || event.key === 'PageDown') {
      const step = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
      const target = new Date(date.getFullYear(), date.getMonth() + step, 1);
      const days = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      target.setDate(Math.min(date.getDate(), days));
      next = toIso(target);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(iso);
      return;
    } else return;
    event.preventDefault();
    if (range && start && !end) hoverIso = next;
    void focusDate(next);
  }

  // Reactive, so every cell redraws when the selection or the preview moves.
  $: cellClass = (iso) => {
    const selected = range ? iso === start || iso === end : iso === value;
    const inside = range && lo && hi && iso > lo && iso < hi;
    const edgeStart = range && lo && hi && iso === lo && lo !== hi;
    const edgeEnd = range && lo && hi && iso === hi && lo !== hi;
    const band = inside || edgeStart || edgeEnd;
    const chosen = selected || Boolean(range && lo && hi && (iso === lo || iso === hi));
    // What is announced follows the real selection only; the hover preview of a
    // range being picked is drawn but never reported as chosen.
    const picked = range ? iso === start || iso === end || (start && end && iso > start && iso < end) : iso === value;
    const role = !range ? '' : iso === start ? startLabel : iso === end ? endLabel : picked ? inRangeLabel : '';
    return {
      chosen,
      picked,
      role,
      cell: band ? `bg-surface-2 ${edgeStart ? 'rounded-s-ui' : ''} ${edgeEnd ? 'rounded-e-ui' : ''}` : '',
      button: chosen
        ? 'bg-ink font-bold text-canvas forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
        : inside
          ? 'text-ink hover:bg-surface'
          : iso === today
            ? 'border border-line text-ink hover:bg-surface'
            : 'text-ink-soft hover:bg-surface hover:text-ink',
    };
  };
</script>

<div bind:this={root} class="select-none {className}" role="group" aria-label={label || undefined}>
  <div class="flex items-center justify-between gap-2">
    <IconButton label={previousLabel} variant="ghost" size="sm" tooltipText="" on:click={() => shiftMonth(-1)}>
      <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m14 6-6 6 6 6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </IconButton>
    <div class="flex flex-1 justify-around gap-6" aria-live="polite">
      {#each shown as view, index (view.key)}
        <p class="text-center text-xs font-bold uppercase tracking-widest text-ink {index > 0 ? 'max-sm:hidden' : ''}">
          {view.title}
        </p>
      {/each}
    </div>
    <IconButton label={nextLabel} variant="ghost" size="sm" tooltipText="" on:click={() => shiftMonth(1)}>
      <svg class="h-4 w-4 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m10 6 6 6-6 6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </IconButton>
  </div>

  <div class="mt-3 flex gap-6 max-sm:flex-col" role="presentation" on:pointerleave={() => (hoverIso = '')}>
    {#each shown as view, index (view.key)}
      {#if index > 0}
        <p class="text-center text-xs font-bold uppercase tracking-widest text-ink sm:hidden" aria-hidden="true">
          {view.title}
        </p>
      {/if}
      <table class="w-full border-collapse" role="grid" aria-label={view.title}>
        <thead>
          <tr>
            {#each weekdays as day}
              <th
                scope="col"
                abbr={day.long}
                class="pb-1 text-center text-whisper font-normal uppercase text-ink-faint"
              >
                {day.short}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each view.weeks as week}
            <tr>
              {#each week as cell}
                {#if cell}
                  {@const look = cellClass(cell.iso)}
                  {@const disabled = off(cell.iso)}
                  <td class="p-0 py-0.5 text-center {look.cell}" role="gridcell">
                    <button
                      type="button"
                      data-date={cell.iso}
                      tabindex={focusedIso === cell.iso ? 0 : -1}
                      aria-disabled={disabled ? 'true' : undefined}
                      aria-pressed={look.picked ? 'true' : 'false'}
                      aria-label={[cell.name, look.role, markSet.has(cell.iso) ? markLabel : '']
                        .filter(Boolean)
                        .join(', ')}
                      aria-current={cell.iso === today ? 'date' : undefined}
                      class="relative inline-flex h-8 w-8 items-center justify-center rounded-ui text-xs tabular-nums outline-none transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ui-focus)] aria-disabled:cursor-not-allowed aria-disabled:opacity-25 max-sm:h-11 max-sm:w-11 sm:touch:h-11 sm:touch:w-11 max-[380px]:h-9 max-[380px]:w-9 max-[340px]:h-8 max-[340px]:w-8 {look.button}"
                      on:click={() => choose(cell.iso)}
                      on:keydown={(event) => onKeydown(event, cell.iso)}
                      on:pointerenter={() => {
                        if (range && start && !end) hoverIso = cell.iso;
                      }}
                    >
                      {cell.day}
                      {#if markSet.has(cell.iso)}
                        <span
                          class="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full {look.chosen
                            ? 'bg-canvas'
                            : 'bg-accent'}"
                          aria-hidden="true"
                        ></span>
                      {/if}
                    </button>
                  </td>
                {:else}
                  <td class="p-0" aria-hidden="true"></td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/each}
  </div>
  <slot name="footer" />
</div>

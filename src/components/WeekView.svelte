<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A week or a day of events laid out by time. `days` columns (1 to 7) start
   * at `date`, between `startHour` and `endHour`; `hourHeight` sets the scale.
   * Events are `{ id, title, start, end, tone?, readonly? }` with local
   * date-times; an event is drawn in the day it starts and clipped to the
   * hours shown. Events that overlap stand side by side.
   *
   * tone: neutral | accent | success | warning | danger
   *
   * With `editable`, an event can be dragged to another time or day and its
   * bottom edge dragged to change its end, snapped to `step` minutes. Each
   * event is also a button for the keyboard: Up and Down move it by `step`,
   * Shift with Up or Down moves its end, Left and Right move it a day in the
   * reading direction, and Enter dispatches `select` as a click does. Every
   * move dispatches `change` with `{ id, start, end }` as local date-times;
   * the host owns the data and writes the change back. The new time is said
   * in a live region, built by `describe(event, start, end)`.
   *
   * The current time is a line across today's column, from `now` or the clock.
   * The plot scrolls inside a box `height` pixels tall and opens at
   * `scrollToHour`. Columns follow the reading direction.
   */
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { isRtl, logicalKey } from '../floating.js';
  import {
    addDays,
    addMinutes,
    dateFormat,
    dayDiff,
    layoutOverlaps,
    minuteOfDay,
    parseMoment,
    snap,
    startOfDay,
    toIsoDate,
    toIsoLocal,
  } from '../schedule.js';

  export let events = [];
  export let date = '';
  export let days = 7;
  export let startHour = 0;
  export let endHour = 24;
  export let scrollToHour = 8;
  export let step = 15;
  export let hourHeight = 48;
  export let height = 560;
  export let editable = true;
  export let now = null;
  export let locale = undefined;
  export let label = 'Schedule';
  export let todayLabel = 'Today';
  export let moveHint = 'Arrow keys move the event, Shift with Up or Down changes its end, Enter opens it.';
  export let describe = null;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const hintId = `ui-week-hint-${uid}`;

  let root;
  let scroller;
  let clock = new Date();
  let timer = null;
  let drag = null;
  let suppressClick = false;
  let announcement = '';

  onMount(() => {
    if (scroller) scroller.scrollTop = Math.max(0, (scrollToHour - startHour) * hourHeight);
    timer = setInterval(() => (clock = new Date()), 60000);
  });
  onDestroy(() => {
    clearInterval(timer);
    stopFollowing();
  });

  $: count = Math.min(7, Math.max(1, Math.round(days) || 1));
  $: first = startOfDay(parseMoment(date) || new Date());
  $: dayList = Array.from({ length: count }, (_, i) => addDays(first, i));
  $: lowMinute = Math.max(0, Math.min(23, startHour)) * 60;
  $: highMinute = Math.max(lowMinute / 60 + 1, Math.min(24, endHour)) * 60;
  $: plotHeight = ((highMinute - lowMinute) / 60) * hourHeight;
  $: hours = Array.from({ length: (highMinute - lowMinute) / 60 }, (_, i) => lowMinute / 60 + i);
  $: current = parseMoment(now) || clock;
  $: todayIso = toIsoDate(current);

  $: weekdayName = dateFormat(locale, { weekday: 'short' });
  $: longDayName = dateFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  $: hourName = dateFormat(locale, { hour: 'numeric' });
  $: timeName = dateFormat(locale, { hour: 'numeric', minute: '2-digit' });

  // Each event's start and end, with the one being dragged at its preview place.
  $: moments = events
    .map((event) => {
      if (drag && drag.id === event.id) return { event, start: drag.start, end: drag.end };
      const start = parseMoment(event.start);
      const parsedEnd = parseMoment(event.end);
      return {
        event,
        start,
        end: parsedEnd && start && parsedEnd > start ? parsedEnd : start && addMinutes(start, step),
      };
    })
    .filter((entry) => entry.start);

  $: columns = dayList.map((day) => {
    const iso = toIsoDate(day);
    const placed = moments
      .filter((entry) => toIsoDate(entry.start) === iso)
      .map((entry) => {
        const from = minuteOfDay(entry.start);
        const to = dayDiff(entry.start, entry.end) > 0 ? 24 * 60 : minuteOfDay(entry.end);
        return { ...entry, from: Math.max(from, lowMinute), to: Math.min(Math.max(to, from + 1), highMinute) };
      })
      .filter((entry) => entry.to > lowMinute && entry.from < highMinute);
    return { day, iso, events: layoutOverlaps(placed) };
  });

  $: nowTop = ((minuteOfDay(current) - lowMinute) / 60) * hourHeight;
  $: showNow = minuteOfDay(current) >= lowMinute && minuteOfDay(current) <= highMinute;

  const tones = {
    neutral: 'var(--ui-ink-soft)',
    accent: 'var(--ui-accent)',
    success: 'var(--ui-success)',
    warning: 'var(--ui-warning)',
    danger: 'var(--ui-danger)',
  };

  // Reactive, not a plain function: the markup calls it, and a plain function
  // hides its use of `timeName`, so a new locale would leave the old times.
  $: timeRange = (start, end) => `${timeName.format(start)} – ${timeName.format(end)}`;

  function say(event, start, end) {
    announcement = describe
      ? describe(event, toIsoLocal(start), toIsoLocal(end))
      : `${event.title}: ${longDayName.format(start)}, ${timeRange(start, end)}`;
  }

  // Keeps a moved event inside the days and hours on screen.
  function clampMove(start, end) {
    const length = (end - start) / 60000;
    let next = start;
    const offset = dayDiff(first, next);
    if (offset < 0) next = addDays(next, -offset);
    if (offset > count - 1) next = addDays(next, count - 1 - offset);
    const minute = minuteOfDay(next);
    const latest = highMinute - length;
    if (minute < lowMinute) next = addMinutes(next, lowMinute - minute);
    else if (minute > latest) next = addMinutes(next, latest - minute);
    return [next, addMinutes(next, length)];
  }

  function clampEnd(start, end) {
    const day = startOfDay(start);
    const earliest = addMinutes(start, step);
    const latest = addMinutes(day, highMinute);
    return end < earliest ? earliest : end > latest ? latest : end;
  }

  function commit(event, start, end) {
    if (
      start.getTime() === parseMoment(event.start)?.getTime() &&
      end.getTime() === parseMoment(event.end)?.getTime()
    ) {
      return false;
    }
    dispatch('change', { id: event.id, start: toIsoLocal(start), end: toIsoLocal(end) });
    say(event, start, end);
    return true;
  }

  function canEdit(event) {
    return editable && !event.readonly;
  }

  function onPointerDown(pointer, entry) {
    if (pointer.button !== 0 || !canEdit(entry.event)) return;
    // The day column, not the list item around the button: that one has no box.
    const column = pointer.currentTarget.closest('[role="list"]');
    drag = {
      id: entry.event.id,
      event: entry.event,
      mode: pointer.target.closest('[data-resize]') ? 'resize' : 'move',
      pointerId: pointer.pointerId,
      x: pointer.clientX,
      y: pointer.clientY,
      origin: [entry.start, entry.end],
      start: entry.start,
      end: entry.end,
      width: column?.getBoundingClientRect().width || 1,
      rtl: isRtl(root),
      moved: false,
    };
    // The window follows the pointer: a move to another day redraws the event in
    // another column, and the element that took the press is gone with its capture.
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }

  function stopFollowing() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  }

  function onPointerMove(pointer) {
    if (!drag || pointer.pointerId !== drag.pointerId) return;
    const dx = pointer.clientX - drag.x;
    const dy = pointer.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    const minutes = snap((dy / hourHeight) * 60, step);
    const [start, end] = drag.origin;
    if (drag.mode === 'resize') {
      drag = { ...drag, moved: true, end: clampEnd(start, addMinutes(end, minutes)) };
    } else {
      const shift = Math.round(dx / drag.width) * (drag.rtl ? -1 : 1);
      const [nextStart, nextEnd] = clampMove(
        addMinutes(addDays(start, shift), minutes),
        addMinutes(addDays(end, shift), minutes),
      );
      drag = { ...drag, moved: true, start: nextStart, end: nextEnd };
    }
  }

  function onPointerUp(pointer) {
    if (!drag || pointer.pointerId !== drag.pointerId) return;
    const finished = drag;
    drag = null;
    stopFollowing();
    if (finished.moved) {
      // The click that ends a drag is not a choice. It may never come, when the
      // press and the release landed on different elements, so the flag lapses.
      suppressClick = true;
      setTimeout(() => (suppressClick = false));
      commit(finished.event, finished.start, finished.end);
    }
  }

  function onClick(event) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    dispatch('select', event);
  }

  async function onKeydown(key, entry) {
    if (!canEdit(entry.event)) return;
    const name = logicalKey(key);
    let start = entry.start;
    let end = entry.end;
    if (name === 'ArrowUp' || name === 'ArrowDown') {
      const delta = name === 'ArrowUp' ? -step : step;
      if (key.shiftKey) end = clampEnd(start, addMinutes(end, delta));
      else [start, end] = clampMove(addMinutes(start, delta), addMinutes(end, delta));
    } else if (name === 'ArrowLeft' || name === 'ArrowRight') {
      const delta = name === 'ArrowRight' ? 1 : -1;
      [start, end] = clampMove(addDays(start, delta), addDays(end, delta));
    } else {
      return;
    }
    key.preventDefault();
    if (!commit(entry.event, start, end)) return;
    // A move to another day redraws the button in another column; focus follows it.
    await tick();
    [...(root?.querySelectorAll('[data-event]') || [])]
      .find((button) => button.dataset.event === String(entry.event.id))
      ?.focus();
  }
</script>

<div bind:this={root} class="min-w-0 {className}">
  <!-- A week with no events in view still has to scroll from the keyboard. -->
  <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
  <div
    bind:this={scroller}
    role="region"
    aria-label={label}
    tabindex="0"
    class="relative overflow-auto rounded-ui border border-line outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
    style="max-height: {height}px"
  >
    <div class="min-w-full" style="width: max(100%, calc(3.5rem + {count} * 4.5rem))">
      <!-- Day headings stay in view while the hours scroll. -->
      <div
        class="sticky top-0 z-20 grid border-b border-line bg-canvas"
        style="grid-template-columns: 3.5rem repeat({count}, minmax(0, 1fr))"
      >
        <div></div>
        {#each columns as column (column.iso)}
          <div class="border-s border-line px-1 py-2 text-center">
            <span class="block text-xs uppercase tracking-widest text-ink-soft">{weekdayName.format(column.day)}</span>
            <span
              class="mt-0.5 inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-sm font-bold tabular-nums {column.iso ===
              todayIso
                ? 'bg-ink text-canvas'
                : 'text-ink'}">{column.day.getDate()}</span
            >
            {#if column.iso === todayIso}<span class="sr-only">{todayLabel}</span>{/if}
          </div>
        {/each}
      </div>

      <div
        class="relative grid"
        style="grid-template-columns: 3.5rem repeat({count}, minmax(0, 1fr)); height: {plotHeight}px"
      >
        <div class="relative" aria-hidden="true">
          {#each hours as hour, i (hour)}
            {#if i > 0}
              <span
                class="absolute end-2 -translate-y-1/2 text-xs tabular-nums text-ink-faint"
                style="top: {i * hourHeight}px">{hourName.format(new Date(2000, 0, 1, hour))}</span
              >
            {/if}
          {/each}
        </div>
        {#each columns as column (column.iso)}
          <div
            class="relative border-s border-line"
            style="background-image: linear-gradient(to bottom, var(--ui-line) 1px, transparent 1px); background-size: 100% {hourHeight}px"
            role="list"
            aria-label={longDayName.format(column.day)}
          >
            {#if showNow && column.iso === todayIso}
              <div
                class="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-danger"
                style="top: {nowTop}px"
                aria-hidden="true"
              >
                <span class="absolute -start-1 -top-1 h-2.5 w-2.5 rounded-full bg-danger"></span>
              </div>
            {/if}
            {#each column.events as entry (entry.event.id)}
              {@const top = ((entry.from - lowMinute) / 60) * hourHeight}
              {@const tall = Math.max(20, ((entry.to - entry.from) / 60) * hourHeight - 2)}
              {@const dragging = drag && drag.id === entry.event.id}
              <div role="listitem" class="contents">
                <button
                  type="button"
                  data-event={entry.event.id}
                  aria-describedby={canEdit(entry.event) ? hintId : undefined}
                  class="absolute z-[1] flex flex-col overflow-hidden rounded-[4px] border-s-[3px] px-1.5 py-0.5 text-start text-xs text-ink outline-none focus-visible:z-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ui-focus)] {canEdit(
                    entry.event,
                  )
                    ? 'cursor-grab touch-none'
                    : 'cursor-pointer'} {dragging ? 'z-30 cursor-grabbing shadow-lift' : ''}"
                  style="top: {top}px; height: {tall}px; inset-inline-start: calc({(entry.column / entry.columns) *
                    100}% + 2px); width: calc({100 / entry.columns}% - 4px); border-color: {tones[entry.event.tone] ||
                    tones.accent}; background: color-mix(in srgb, {tones[entry.event.tone] ||
                    tones.accent} 16%, var(--ui-bg))"
                  on:pointerdown={(pointer) => onPointerDown(pointer, entry)}
                  on:click={() => onClick(entry.event)}
                  on:keydown={(key) => onKeydown(key, entry)}
                >
                  <span class="truncate font-bold" dir="auto">{entry.event.title}</span>
                  {#if tall >= 34}
                    <!-- Full ink: the soft ink falls under 4.5:1 on a tinted event. -->
                    <span class="truncate tabular-nums text-ink" dir="auto">{timeRange(entry.start, entry.end)}</span>
                  {:else}
                    <span class="sr-only">{timeRange(entry.start, entry.end)}</span>
                  {/if}
                  {#if canEdit(entry.event)}
                    <span data-resize class="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize" aria-hidden="true"
                    ></span>
                  {/if}
                </button>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>
  {#if editable}
    <p id={hintId} class="sr-only">{moveHint}</p>
  {/if}
  <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
</div>

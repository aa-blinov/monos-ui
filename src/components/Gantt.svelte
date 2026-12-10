<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * Tasks over dates: a row per task with a bar from its start to its end day,
   * both included. Tasks are `{ id, name, start, end, progress?, tone?,
   * readonly? }` with ISO dates and `progress` from 0 to 1. The axis runs from
   * `from` to `to`, or a day either side of the tasks; `scale` labels each day
   * or each week, and `dayWidth` sets the pixels per day. A long range
   * scrolls sideways inside its box, never the page; the task names stay in
   * view at the start.
   *
   * scale: day | week
   * tone: neutral | accent | success | warning | danger
   *
   * The bars are one stop for the keyboard: Up and Down go to the next task,
   * Home and End to the first and last, Enter dispatches `select`. Each bar
   * says its name, its dates and `progressLabel(progress)`. With `editable`, a
   * bar can be dragged to other days and its end edge dragged to change its
   * length; Left and Right move it a day in the reading direction and Shift
   * with Left or Right moves its end. Every move dispatches `change` with
   * `{ id, start, end }` as ISO dates and is said in a live region, built by
   * `describe(task, start, end)`. Today is a line across the rows.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { isRtl, logicalKey } from '../floating.js';
  import { addDays, dateFormat, dayDiff, parseMoment, startOfDay, toIsoDate } from '../schedule.js';

  export let tasks = [];
  export let from = '';
  export let to = '';
  export let scale = 'day';
  export let dayWidth = null;
  export let today = '';
  export let editable = false;
  export let locale = undefined;
  export let label = 'Timeline';
  export let taskHeading = 'Task';
  export let listWidth = 176;
  export let progressLabel = (progress) => `${Math.round(progress * 100)}% done`;
  export let moveHint = 'Left and Right move the task a day, Shift with Left or Right changes its end.';
  export let describe = null;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const hintId = `ui-gantt-hint-${uid}`;

  let root;
  let cursor = 0;
  let drag = null;
  let suppressClick = false;
  let announcement = '';

  const tones = {
    neutral: 'var(--ui-ink-soft)',
    accent: 'var(--ui-accent)',
    success: 'var(--ui-success)',
    warning: 'var(--ui-warning)',
    danger: 'var(--ui-danger)',
  };

  $: perDay = dayWidth ?? (scale === 'week' ? 14 : 32);
  $: rows = tasks
    .map((task) => {
      if (drag && drag.id === task.id) return { task, start: drag.start, end: drag.end };
      const start = parseMoment(task.start);
      const end = parseMoment(task.end);
      return { task, start: start && startOfDay(start), end: end && start && end >= start ? startOfDay(end) : start };
    })
    .filter((row) => row.start);
  $: first = startOfDay(
    parseMoment(from) || (rows.length ? addDays(new Date(Math.min(...rows.map((row) => row.start))), -1) : new Date()),
  );
  $: last = startOfDay(
    parseMoment(to) ||
      (rows.length ? addDays(new Date(Math.max(...rows.map((row) => row.end))), 1) : addDays(first, 14)),
  );
  $: dayCount = Math.max(1, dayDiff(first, last) + 1);
  $: trackWidth = dayCount * perDay;
  $: todayDate = startOfDay(parseMoment(today) || new Date());
  $: todayOffset = dayDiff(first, todayDate);

  $: dayNumber = dateFormat(locale, { day: 'numeric' });
  $: monthName = dateFormat(locale, { month: 'short', year: 'numeric' });
  $: shortDate = dateFormat(locale, { day: 'numeric', month: 'short' });
  $: longDate = dateFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });

  // A run of days per month for the top row, and a tick per day or per Monday below it.
  $: months = (() => {
    const out = [];
    for (let i = 0; i < dayCount; i += 1) {
      const day = addDays(first, i);
      const key = `${day.getFullYear()}-${day.getMonth()}`;
      if (!out.length || out[out.length - 1].key !== key) out.push({ key, day, offset: i, length: 1 });
      else out[out.length - 1].length += 1;
    }
    return out;
  })();
  $: ticks = Array.from({ length: dayCount }, (_, i) => ({ i, day: addDays(first, i) })).filter(
    ({ day }) => scale !== 'week' || day.getDay() === 1,
  );

  $: if (cursor > rows.length - 1) cursor = Math.max(0, rows.length - 1);

  onDestroy(stopFollowing);

  function canEdit(task) {
    return editable && !task.readonly;
  }

  // Reactive, not a plain function: the markup calls it, and a plain function
  // hides what it reads, so a new locale or label would leave the old text.
  $: nameOf = (row) => {
    const range = `${longDate.format(row.start)} – ${longDate.format(row.end)}`;
    const progress = Number.isFinite(row.task.progress) ? `, ${progressLabel(row.task.progress)}` : '';
    return `${row.task.name}, ${range}${progress}`;
  };

  function say(task, start, end) {
    announcement = describe
      ? describe(task, toIsoDate(start), toIsoDate(end))
      : `${task.name}: ${longDate.format(start)} – ${longDate.format(end)}`;
  }

  function commit(task, start, end) {
    if (toIsoDate(start) === task.start && toIsoDate(end) === task.end) return false;
    dispatch('change', { id: task.id, start: toIsoDate(start), end: toIsoDate(end) });
    say(task, start, end);
    return true;
  }

  function bars() {
    return [...(root?.querySelectorAll('[data-task]') || [])];
  }

  async function focusRow(index) {
    cursor = index;
    await tick();
    bars()[index]?.focus();
  }

  async function onKeydown(key, row, index) {
    const name = logicalKey(key);
    if (name === 'ArrowDown' || name === 'ArrowUp') {
      key.preventDefault();
      const next = Math.min(rows.length - 1, Math.max(0, index + (name === 'ArrowDown' ? 1 : -1)));
      void focusRow(next);
      return;
    }
    if (name === 'Home' || name === 'End') {
      key.preventDefault();
      void focusRow(name === 'Home' ? 0 : rows.length - 1);
      return;
    }
    if ((name === 'ArrowLeft' || name === 'ArrowRight') && canEdit(row.task)) {
      key.preventDefault();
      const delta = name === 'ArrowRight' ? 1 : -1;
      let start = row.start;
      let end = row.end;
      if (key.shiftKey) {
        end = addDays(end, delta);
        if (end < start) end = start;
      } else {
        start = addDays(start, delta);
        end = addDays(end, delta);
      }
      if (commit(row.task, start, end)) {
        await tick();
        bars()
          .find((bar) => bar.dataset.task === String(row.task.id))
          ?.focus();
      }
    }
  }

  function onPointerDown(pointer, row) {
    if (pointer.button !== 0 || !canEdit(row.task)) return;
    drag = {
      id: row.task.id,
      task: row.task,
      mode: pointer.target.closest('[data-resize]') ? 'resize' : 'move',
      pointerId: pointer.pointerId,
      x: pointer.clientX,
      origin: [row.start, row.end],
      start: row.start,
      end: row.end,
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
    if (!drag.moved && Math.abs(dx) < 4) return;
    const shift = Math.round(dx / perDay) * (drag.rtl ? -1 : 1);
    const [start, end] = drag.origin;
    if (drag.mode === 'resize') {
      const nextEnd = addDays(end, shift);
      drag = { ...drag, moved: true, end: nextEnd < start ? start : nextEnd };
    } else {
      drag = { ...drag, moved: true, start: addDays(start, shift), end: addDays(end, shift) };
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
      commit(finished.task, finished.start, finished.end);
    }
  }

  function onClick(task, index) {
    cursor = index;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    dispatch('select', task);
  }
</script>

<div bind:this={root} class="min-w-0 {className}">
  <div class="overflow-x-auto rounded-ui border border-line" role="region" aria-label={label}>
    <div style="width: {listWidth + trackWidth}px">
      <div class="flex border-b border-line" aria-hidden="true">
        <div
          class="sticky start-0 z-10 flex shrink-0 items-end border-e border-line bg-canvas px-3 pb-1.5 text-xs uppercase tracking-widest text-ink-soft"
          style="width: {listWidth}px"
        >
          {taskHeading}
        </div>
        <div class="relative h-11 shrink-0" style="width: {trackWidth}px">
          {#each months as month (month.key)}
            <span
              class="absolute top-1 truncate border-s border-line px-1.5 text-xs font-bold text-ink"
              dir="auto"
              style="inset-inline-start: {month.offset * perDay}px; width: {month.length * perDay}px"
              >{monthName.format(month.day)}</span
            >
          {/each}
          {#each ticks as mark (mark.i)}
            <span
              class="absolute bottom-1 text-xs tabular-nums {scale === 'week'
                ? 'ps-1 text-start'
                : 'text-center'} {dayDiff(mark.day, todayDate) === 0 ? 'font-bold text-ink' : 'text-ink-faint'}"
              style="inset-inline-start: {mark.i * perDay}px; width: {scale === 'week' ? perDay * 7 : perDay}px"
              >{scale === 'week' ? shortDate.format(mark.day) : dayNumber.format(mark.day)}</span
            >
          {/each}
        </div>
      </div>

      <ul class="relative">
        {#each rows as row, index (row.task.id)}
          {@const offset = dayDiff(first, row.start) * perDay}
          {@const length = (dayDiff(row.start, row.end) + 1) * perDay}
          {@const tone = tones[row.task.tone] || tones.accent}
          {@const progress = Math.min(1, Math.max(0, Number(row.task.progress) || 0))}
          <li class="flex border-b border-line last:border-b-0">
            <div
              class="sticky start-0 z-10 flex shrink-0 items-center truncate border-e border-line bg-canvas px-3 text-sm text-ink"
              style="width: {listWidth}px"
              aria-hidden="true"
            >
              <span class="truncate" dir="auto">{row.task.name}</span>
            </div>
            <div
              class="relative h-10 shrink-0"
              style="width: {trackWidth}px; background-image: linear-gradient(to right, var(--ui-line) 1px, transparent 1px); background-size: {scale ===
              'week'
                ? perDay * 7
                : perDay}px 100%"
            >
              {#if todayOffset >= 0 && todayOffset < dayCount}
                <span
                  class="pointer-events-none absolute inset-y-0 z-[1] w-0.5 bg-danger"
                  style="inset-inline-start: {todayOffset * perDay + perDay / 2}px"
                  aria-hidden="true"
                ></span>
              {/if}
              <button
                type="button"
                data-task={row.task.id}
                tabindex={index === cursor ? 0 : -1}
                aria-label={nameOf(row)}
                aria-describedby={canEdit(row.task) ? hintId : undefined}
                class="absolute top-2 z-[2] h-6 overflow-hidden rounded-[4px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] {canEdit(
                  row.task,
                )
                  ? 'cursor-grab touch-none'
                  : 'cursor-pointer'} {drag && drag.id === row.task.id ? 'cursor-grabbing shadow-lift' : ''}"
                style="inset-inline-start: {offset + 1}px; width: {Math.max(
                  perDay - 2,
                  length - 2,
                )}px; background: color-mix(in srgb, {tone} 35%, var(--ui-bg))"
                on:pointerdown={(pointer) => onPointerDown(pointer, row)}
                on:click={() => onClick(row.task, index)}
                on:keydown={(key) => onKeydown(key, row, index)}
              >
                <span
                  class="absolute inset-y-0 start-0"
                  style="width: {progress * 100}%; background: {tone}"
                  aria-hidden="true"
                ></span>
                {#if canEdit(row.task)}
                  <span data-resize class="absolute inset-y-0 end-0 w-2 cursor-ew-resize" aria-hidden="true"></span>
                {/if}
              </button>
            </div>
          </li>
        {/each}
      </ul>
    </div>
  </div>
  {#if editable}
    <p id={hintId} class="sr-only">{moveHint}</p>
  {/if}
  <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
</div>

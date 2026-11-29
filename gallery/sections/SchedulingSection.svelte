<script>
  import { locale } from '../locale.js';
  import { Agenda, Gantt, SegmentedControl, SlotPicker, WeekView } from '../../src/index.js';

  const pad = (number) => String(number).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const at = (date, hours, minutes = 0) => `${iso(date)}T${pad(hours)}:${pad(minutes)}`;
  const plus = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

  // Everything hangs off this week's Monday, so the current-time line and "Today" show on any visit.
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = plus(today, -((today.getDay() + 6) % 7));

  let events = [
    { id: 'standup-1', title: 'Stand-up', start: at(monday, 9, 30), end: at(monday, 9, 45), tone: 'neutral' },
    { id: 'plan', title: 'Plan the release', start: at(monday, 10), end: at(monday, 11, 30) },
    { id: 'review', title: 'Design review', start: at(monday, 10, 30), end: at(monday, 12), tone: 'warning' },
    {
      id: 'standup-2',
      title: 'Stand-up',
      start: at(plus(monday, 1), 9, 30),
      end: at(plus(monday, 1), 9, 45),
      tone: 'neutral',
    },
    {
      id: 'write',
      title: 'Write the changelog',
      start: at(plus(monday, 1), 13),
      end: at(plus(monday, 1), 15),
      tone: 'success',
    },
    {
      id: 'dentist',
      title: 'Dentist',
      start: at(plus(monday, 2), 16),
      end: at(plus(monday, 2), 17),
      tone: 'danger',
      readonly: true,
    },
    { id: 'lunch', title: 'Lunch with Ada', start: at(plus(monday, 3), 12, 30), end: at(plus(monday, 3), 13, 30) },
    { id: 'retro', title: 'Retro', start: at(plus(monday, 4), 15), end: at(plus(monday, 4), 16), tone: 'warning' },
    { id: 'hike', title: 'Hike', start: at(plus(monday, 5), 9), end: at(plus(monday, 5), 13), tone: 'success' },
  ];
  let days = '7';
  let picked = '';

  function move(event) {
    const { id, start, end } = event.detail;
    events = events.map((item) => (item.id === id ? { ...item, start, end } : item));
  }

  // What is next from today: the week's events still ahead, plus a few set around today.
  $: agenda = [
    ...events,
    { id: 'call', title: 'Call with the printer', start: at(today, 11), end: at(today, 11, 30), tone: 'accent' },
    { id: 'read', title: 'Read the proofs', start: at(today, 15), end: at(today, 17), description: 'Chapters 3 to 5' },
    { id: 'offsite', title: 'Team offsite', start: iso(plus(today, 1)), allDay: true, tone: 'accent' },
    { id: 'ship', title: 'Ship 3.2', start: at(plus(today, 2), 10), tone: 'success' },
    {
      id: 'tax',
      title: 'Tax return due',
      start: at(plus(today, 3), 9),
      end: at(plus(today, 3), 9, 30),
      tone: 'danger',
    },
  ].filter((event) => event.start.slice(0, 10) >= iso(today));

  // Free and taken times for the next three working days.
  const slotDays = [1, 2, 3].map((offset) => iso(plus(today, offset)));
  const slots = slotDays.flatMap((day, d) =>
    [9, 10, 11, 14, 15, 16].flatMap((hour, h) =>
      [0, 30].map((minutes, m) => ({
        start: `${day}T${pad(hour)}:${pad(minutes)}`,
        available: (d * 5 + h * 3 + m) % 4 !== 0,
      })),
    ),
  );
  let slot = '';

  let tasks = [
    {
      id: 'research',
      name: 'Research',
      start: iso(plus(monday, -7)),
      end: iso(plus(monday, -2)),
      progress: 1,
      tone: 'success',
    },
    { id: 'design', name: 'Design', start: iso(plus(monday, -3)), end: iso(plus(monday, 4)), progress: 0.6 },
    { id: 'build', name: 'Build', start: iso(plus(monday, 2)), end: iso(plus(monday, 16)), progress: 0.2 },
    {
      id: 'test',
      name: 'Test with readers',
      start: iso(plus(monday, 12)),
      end: iso(plus(monday, 19)),
      progress: 0,
      tone: 'warning',
    },
    { id: 'ship', name: 'Ship', start: iso(plus(monday, 20)), end: iso(plus(monday, 20)), progress: 0, tone: 'danger' },
  ];

  function moveTask(event) {
    const { id, start, end } = event.detail;
    tasks = tasks.map((task) => (task.id === id ? { ...task, start, end } : task));
  }
</script>

<section id="scheduling" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Scheduling</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    A week to plan in, a list of what is next, free times to book and a plan over weeks. Dates stay plain ISO strings;
    every drag or key move sends a change and the page writes it back.
  </p>

  <div class="mt-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h3 class="text-sm font-bold">Week view</h3>
      <div class="w-48">
        <SegmentedControl
          label="Days shown"
          full
          size="sm"
          bind:value={days}
          options={[
            { value: '1', label: 'Day' },
            { value: '3', label: '3 days' },
            { value: '7', label: 'Week' },
          ]}
        />
      </div>
    </div>
    <p class="mt-1 text-xs text-ink-soft">
      Drag an event or its bottom edge; or focus one and use the arrows, Shift with Up or Down for its end. The dentist
      is read-only.
    </p>
    <WeekView
      locale={$locale}
      class="mt-3"
      label="This week"
      {events}
      date={iso(days === '7' ? monday : today)}
      days={Number(days)}
      startHour={7}
      endHour={21}
      scrollToHour={8}
      height={420}
      on:change={move}
      on:select={(event) => (picked = event.detail.title)}
    />
  </div>

  <div class="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Agenda</h3>
      <Agenda
        locale={$locale}
        class="mt-3"
        label="Coming up"
        events={agenda}
        on:select={(event) => (picked = event.detail.title)}
      />
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Slot picker</h3>
      <p class="mt-1 text-xs text-ink-soft">One stop; arrows move through the free times and choose as they go.</p>
      <SlotPicker
        locale={$locale}
        class="mt-3"
        label="Book a call"
        {slots}
        days={slotDays}
        name="call"
        bind:value={slot}
      />
      <p class="mt-3 text-xs text-ink-faint" aria-live="polite">{slot ? `Chosen: ${slot}` : 'Nothing chosen yet.'}</p>
    </div>
  </div>

  <div class="mt-10">
    <h3 class="text-sm font-bold">Gantt</h3>
    <p class="mt-1 text-xs text-ink-soft">
      Drag a bar or its end; the arrows move between tasks, Left and Right move a task.
    </p>
    <Gantt
      locale={$locale}
      class="mt-3"
      label="Release plan"
      {tasks}
      editable
      on:change={moveTask}
      on:select={(event) => (picked = event.detail.name)}
    />
  </div>
  <p class="mt-4 text-xs text-ink-faint" aria-live="polite">
    {picked ? `Opened ${picked}` : 'Click an event or press Enter on one.'}
  </p>
</section>

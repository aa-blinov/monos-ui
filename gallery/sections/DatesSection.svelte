<script>
  import { locale } from '../locale.js';
  import { Calendar, DatePicker, DateRangePicker, TimePicker } from '../../src/index.js';

  const pad = (number) => String(number).padStart(2, '0');
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const shift = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return iso(date);
  };

  let day = shift(0);
  let trip = { start: shift(3), end: shift(9) };
  let period = { start: '', end: '' };
  let meeting = '10:30';
  let reminder = '';

  // Days with notes carry a dot in the calendar.
  const marks = [shift(-6), shift(-3), shift(-1), shift(0), shift(2), shift(5), shift(12)];

  const presets = [
    { label: 'Today', start: shift(0), end: shift(0) },
    { label: 'Last 7 days', start: shift(-6), end: shift(0) },
    { label: 'Last 30 days', start: shift(-29), end: shift(0) },
    { label: 'Next week', start: shift(7), end: shift(13) },
  ];

  $: dayLabel = new Intl.DateTimeFormat($locale, { dateStyle: 'full' }).format(new Date(`${day}T00:00`));
</script>

<section id="dates" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Dates and times</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    A calendar that lives in the page, a range with presets, and a time you can type the way you say it:
    <span class="text-ink">930</span>, <span class="text-ink">9:30 pm</span> or <span class="text-ink">21.30</span>.
    Dots mark days with notes.
  </p>
  <div class="mt-4 grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
    <div class="rounded-ui border border-line p-4">
      <Calendar locale={$locale} bind:value={day} {marks} markLabel="has notes" label="Notes by day" />
      <p class="mt-3 border-t border-line pt-3 text-xs text-ink-soft">{dayLabel}</p>
    </div>
    <div class="grid content-start gap-6 sm:grid-cols-2">
      <DatePicker locale={$locale} label="Due" bind:value={day} />
      <DateRangePicker
        locale={$locale}
        label="Trip"
        bind:value={trip}
        {marks}
        markLabel="has notes"
        hint="Two months on a wide screen, one on a phone"
      />
      <DateRangePicker locale={$locale} label="Report period" bind:value={period} {presets} />
      <TimePicker locale={$locale} label="Meeting" bind:value={meeting} step={15} min="08:00" max="20:00" />
      <TimePicker
        locale={$locale}
        label="Reminder"
        bind:value={reminder}
        variant="boxed"
        hint="Type any minute; the list is a shortcut"
      />
      <div class="text-xs leading-relaxed text-ink-faint">
        Values: <span class="text-ink-soft">{day}</span>,
        <span class="text-ink-soft">{trip.start || '?'} – {trip.end || '?'}</span>,
        <span class="text-ink-soft">{meeting || 'no time'}</span>
      </div>
    </div>
  </div>
</section>

import { afterEach, expect, test } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import Agenda from '../src/components/Agenda.svelte';
import AttachmentCard from '../src/components/AttachmentCard.svelte';
import BarChart from '../src/components/BarChart.svelte';
import Calendar from '../src/components/Calendar.svelte';
import CommentThread from '../src/components/CommentThread.svelte';
import DatePicker from '../src/components/DatePicker.svelte';
import DateRangePicker from '../src/components/DateRangePicker.svelte';
import DonutChart from '../src/components/DonutChart.svelte';
import Gantt from '../src/components/Gantt.svelte';
import Heatmap from '../src/components/Heatmap.svelte';
import LineChart from '../src/components/LineChart.svelte';
import MaskedField from '../src/components/MaskedField.svelte';
import NotificationCenter from '../src/components/NotificationCenter.svelte';
import NumberField from '../src/components/NumberField.svelte';
import Price from '../src/components/Price.svelte';
import ProductCard from '../src/components/ProductCard.svelte';
import RelativeTime from '../src/components/RelativeTime.svelte';
import ScatterChart from '../src/components/ScatterChart.svelte';
import SlotPicker from '../src/components/SlotPicker.svelte';
import Sparkline from '../src/components/Sparkline.svelte';
import TimePicker from '../src/components/TimePicker.svelte';
import WeekView from '../src/components/WeekView.svelte';

afterEach(() => cleanup());

// A fixed past moment, so a relative time reads the same in both renders.
const hourAgo = Date.now() - 3 * 3600 * 1000;

// Every component that takes `locale`, with props that make it write dates, times or numbers.
const cases = [
  [
    'Agenda',
    Agenda,
    {
      events: [{ id: 'a', title: 'Standup', start: '2026-11-30T09:30', end: '2026-11-30T10:00' }],
      from: '2026-11-30',
      to: '2026-12-01',
    },
  ],
  ['AttachmentCard', AttachmentCard, { name: 'report.pdf', size: 1234567 }],
  ['BarChart', BarChart, { label: 'Hours', labels: ['Jan', 'Feb'], series: [{ name: 'A', values: [1234.5, 2] }] }],
  ['LineChart', LineChart, { label: 'Notes', labels: ['Jan', 'Feb'], series: [{ name: 'A', values: [1234.5, 2] }] }],
  [
    'DonutChart',
    DonutChart,
    {
      label: 'Time',
      items: [
        { label: 'A', value: 1234.5 },
        { label: 'B', value: 2 },
      ],
    },
  ],
  [
    'ScatterChart',
    ScatterChart,
    {
      label: 'Words',
      series: [
        {
          name: 'A',
          points: [
            { x: 1234.5, y: 2.5, label: 'Draft' },
            { x: 3000, y: 1 },
          ],
        },
      ],
    },
    // The point is spoken and drawn in its tooltip once the chart has focus.
    (container) => fireEvent.focus(container.querySelector('[role="slider"]')),
  ],
  ['Sparkline', Sparkline, { label: 'Notes', values: [1234.5, 2, 1500.25] }],
  ['Heatmap', Heatmap, { label: 'Edits', rows: ['Mon'], columns: ['8', '10'], values: [[1234.5, 2]] }],
  ['Calendar', Calendar, { label: 'Day', value: '2026-11-30' }],
  ['DatePicker', DatePicker, { label: 'Due', value: '2026-11-30' }],
  ['DateRangePicker', DateRangePicker, { label: 'Trip', value: { start: '2026-11-30', end: '2026-12-02' } }],
  ['TimePicker', TimePicker, { label: 'At', value: '13:30' }],
  ['NumberField', NumberField, { label: 'Amount', value: 1234.5, step: 0.1 }],
  ['RelativeTime', RelativeTime, { date: hourAgo, live: false }],
  ['Price', Price, { amount: 1234.5, compareAt: 1500, currency: 'EUR' }],
  ['ProductCard', ProductCard, { title: 'Lamp', price: 1234.5, compareAt: 1500, currency: 'EUR' }],
  [
    'MaskedField',
    MaskedField,
    { label: 'Amount', currency: 'EUR', value: '1234.5' },
    // An amount is written out once the field is left.
    (container) => fireEvent.blur(container.querySelector('input')),
  ],
  [
    'SlotPicker',
    SlotPicker,
    {
      label: 'Time',
      slots: [
        { start: '2026-11-30T09:30', available: true },
        { start: '2026-12-01T13:00', available: false },
      ],
    },
  ],
  [
    'Gantt',
    Gantt,
    {
      tasks: [{ id: 't', name: 'Draft', start: '2026-11-30', end: '2026-12-04', progress: 0.5 }],
      from: '2026-11-28',
      to: '2026-12-10',
      today: '2026-12-01',
    },
  ],
  [
    'WeekView',
    WeekView,
    {
      date: '2026-11-30',
      days: 3,
      now: '2026-11-30T10:00',
      events: [{ id: 'e', title: 'Review', start: '2026-11-30T13:00', end: '2026-11-30T14:30' }],
    },
  ],
  [
    'CommentThread',
    CommentThread,
    { comments: [{ id: '1', author: { name: 'Ada' }, body: 'Looks good', createdAt: hourAgo }] },
  ],
  [
    'NotificationCenter',
    NotificationCenter,
    { open: true, items: [{ id: '1', title: 'Shared', time: hourAgo, read: false }] },
  ],
];

// Generated ids differ between two instances; they are not what a locale changes.
// A field's text is its value property, which the markup does not show, so it is added.
const normalise = (container) =>
  `${container.innerHTML}|${[...container.querySelectorAll('input, textarea')].map((field) => field.value).join('|')}`
    .replace(/ui-[a-z-]+-\d+(-[a-z0-9-]+)?/g, 'ID')
    .replace(/\s+/g, ' ');

async function settle() {
  for (let i = 0; i < 3; i += 1) await tick();
}

// A component that formats inside a plain function called from its markup keeps
// the old language when `locale` changes, since Svelte cannot see that the
// function reads it. A switched instance has to match a fresh one.
test.each(cases)('%s rewrites its dates and numbers when the locale changes', async (_, Component, props, prepare) => {
  const fresh = render(Component, { props: { ...props, locale: 'de-DE' } });
  await prepare?.(fresh.container);
  await settle();
  const expected = normalise(fresh.container);
  cleanup();

  const switched = render(Component, { props: { ...props, locale: 'en-US' } });
  await prepare?.(switched.container);
  await settle();
  const before = normalise(switched.container);
  switched.component.$set({ locale: 'de-DE' });
  await settle();
  const after = normalise(switched.container);

  // The English render must differ, or the case proves nothing.
  expect(before).not.toBe(expected);
  expect(after).toBe(expected);
});

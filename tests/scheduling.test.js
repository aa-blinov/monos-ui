import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { dateRange, dayDiff, layoutOverlaps, parseMoment, toIsoDate, toIsoLocal } from '../src/schedule.js';
import Agenda from '../src/components/Agenda.svelte';
import Gantt from '../src/components/Gantt.svelte';
import SlotPicker from '../src/components/SlotPicker.svelte';
import WeekView from '../src/components/WeekView.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => cleanup());

// jsdom has no PointerEvent, so a mouse event carries the coordinates and the pointer fields are added to it.
function pointer(target, type, { id = 1, x = 0, y = 0 } = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: 'mouse' } });
  return fireEvent(target, event);
}

describe('schedule maths', () => {
  test('an ISO date is local midnight and a moment writes back without a zone', () => {
    const day = parseMoment('2026-03-08');
    expect([day.getFullYear(), day.getMonth(), day.getDate(), day.getHours()]).toEqual([2026, 2, 8, 0]);
    expect(toIsoLocal(parseMoment('2026-03-08T09:05'))).toBe('2026-03-08T09:05');
    expect(parseMoment('not a date')).toBeNull();
  });

  test('days are counted by the calendar, so a short or long day still counts once', () => {
    expect(dayDiff(parseMoment('2026-03-28T23:00'), parseMoment('2026-03-30T01:00'))).toBe(2);
    expect(dayDiff(parseMoment('2026-10-24'), parseMoment('2026-10-26'))).toBe(2);
    expect(dateRange('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });

  test('overlapping events share their width; a lone one takes it all', () => {
    const placed = layoutOverlaps([
      { id: 'a', from: 600, to: 690 },
      { id: 'b', from: 630, to: 720 },
      { id: 'c', from: 700, to: 760 },
      { id: 'd', from: 800, to: 860 },
    ]);
    const by = Object.fromEntries(placed.map((item) => [item.id, item]));
    expect([by.a.column, by.b.column, by.c.column]).toEqual([0, 1, 0]);
    expect(by.a.columns).toBe(2);
    expect(by.d).toMatchObject({ column: 0, columns: 1 });
  });
});

describe('Agenda', () => {
  const events = [
    { id: 'lunch', title: 'Lunch', start: '2026-11-30T12:30', end: '2026-11-30T13:30' },
    { id: 'offsite', title: 'Offsite', start: '2026-11-30', allDay: true },
    { id: 'tax', title: 'Tax return', start: '2026-12-02T09:00', tone: 'danger' },
    { id: 'early', title: 'Stand-up', start: '2026-11-30T09:30', end: '2026-11-30T09:45' },
  ];

  test('groups by day, all-day first and then by time, and names today in words', () => {
    render(Agenda, { props: { events, today: '2026-11-30', locale: 'en-US', label: 'Coming up' } });
    const list = screen.getByRole('region', { name: 'Coming up' });
    const headings = within(list).getAllByRole('heading');
    expect(headings.map((heading) => heading.textContent.replace(/\s+/g, ' ').trim())).toEqual([
      'Monday, November 30 Today',
      'Wednesday, December 2',
    ]);
    const firstDay = headings[0].closest('li');
    expect(
      within(firstDay)
        .getAllByRole('button')
        .map((button) => button.textContent.replace(/\s+/g, ' ').trim()),
    ).toEqual(['All day Offsite', '9:30 AM – 9:45 AM Stand-up', '12:30 PM – 1:30 PM Lunch']);
  });

  test('a toned event says its word, not only its colour', () => {
    render(Agenda, { props: { events, today: '2026-11-30', locale: 'en-US' } });
    expect(screen.getByRole('button', { name: /Tax return/ }).textContent).toContain('Problem:');
  });

  test('with showEmptyDays every day in the range is listed', () => {
    render(Agenda, {
      props: {
        events,
        from: '2026-11-30',
        to: '2026-12-02',
        showEmptyDays: true,
        locale: 'en-US',
        emptyDayLabel: 'Free',
      },
    });
    expect(screen.getAllByRole('heading')).toHaveLength(3);
    expect(screen.getByText('Free')).toBeTruthy();
  });

  test('from and to limit the days, and an empty list says so', async () => {
    const { component } = render(Agenda, { props: { events, from: '2026-12-01', locale: 'en-US' } });
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    component.$set({ events: [] });
    await tick();
    expect(screen.getByText('Nothing scheduled')).toBeTruthy();
  });

  test('a click selects the event', async () => {
    const { component } = render(Agenda, { props: { events, locale: 'en-US' } });
    const select = vi.fn();
    component.$on('select', select);
    await fireEvent.click(screen.getByRole('button', { name: /Lunch/ }));
    expect(select.mock.calls[0][0].detail.id).toBe('lunch');
  });
});

describe('SlotPicker', () => {
  const slots = [
    { start: '2026-12-01T09:00', available: false },
    { start: '2026-12-01T09:30' },
    { start: '2026-12-01T10:00' },
    { start: '2026-12-02T09:00' },
    { start: '2026-12-02T09:30', available: false },
    { start: '2026-12-02T10:00' },
  ];
  const days = ['2026-12-01', '2026-12-02', '2026-12-03'];

  test('is a radio group with one stop, and a taken slot says so and cannot be chosen', () => {
    render(SlotPicker, { slots, days, label: 'Book a call', locale: 'en-GB' });
    const group = screen.getByRole('radiogroup', { name: 'Book a call' });
    const radios = within(group).getAllByRole('radio');
    expect(radios.filter((item) => item.tabIndex === 0)).toHaveLength(1);
    expect(radios[1].tabIndex).toBe(0);
    expect(radios[0].disabled).toBe(true);
    expect(radios[0].textContent).toContain('taken');
    // A day with no free time still shows.
    expect(screen.getByText('No times')).toBeTruthy();
  });

  test('Down chooses the next free time, skipping a taken one', async () => {
    const { component } = render(SlotPicker, { slots, days, label: 'Book', locale: 'en-GB' });
    const change = vi.fn();
    component.$on('change', change);
    const slot = (key) => document.querySelector(`[data-slot="${key}"]`);
    slot('0-1').focus();
    await fireEvent.keyDown(slot('0-1'), { key: 'ArrowDown' });
    await tick();
    expect(slot('0-2').getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(slot('0-2'));
    expect(change.mock.calls[0][0].detail.start).toBe('2026-12-01T10:00');
  });

  test('Right goes to the nearest free slot of the next day, in the reading direction', async () => {
    render(DirHarness, { props: { component: SlotPicker, props: { slots, days, label: 'Book', locale: 'en-GB' } } });
    const first = document.querySelector('[data-slot="0-1"]');
    first.focus();
    // Right to left: the left arrow goes forward, to the next day's row 1, which is taken, so row 0 or 2.
    await fireEvent.keyDown(first, { key: 'ArrowLeft' });
    await tick();
    expect(['1-0', '1-2']).toContain(document.activeElement.dataset.slot);
    expect(document.activeElement.getAttribute('aria-checked')).toBe('true');
  });

  test('with a name, the chosen start goes with a form', async () => {
    const { container, component } = render(SlotPicker, { slots, days, name: 'call', label: 'Book', locale: 'en-GB' });
    component.$set({ value: '2026-12-02T10:00' });
    await tick();
    expect(container.querySelector('input[type="hidden"][name="call"]').value).toBe('2026-12-02T10:00');
    expect(document.querySelector('[data-slot="1-2"]').tabIndex).toBe(0);
  });
});

describe('WeekView', () => {
  const events = [
    { id: 'plan', title: 'Plan', start: '2026-11-30T10:00', end: '2026-11-30T11:00' },
    { id: 'review', title: 'Review', start: '2026-11-30T10:30', end: '2026-11-30T11:30', tone: 'warning' },
    { id: 'dentist', title: 'Dentist', start: '2026-12-01T16:00', end: '2026-12-01T17:00', readonly: true },
    { id: 'late', title: 'Late', start: '2026-12-02T19:30', end: '2026-12-02T20:00' },
  ];
  const base = {
    events,
    date: '2026-11-30',
    startHour: 8,
    endHour: 20,
    hourHeight: 48,
    step: 15,
    locale: 'en-GB',
    now: '2026-12-01T12:00',
  };
  const button = (id) => document.querySelector(`[data-event="${id}"]`);

  test('draws a column per day and each event at its time', () => {
    render(WeekView, { props: { ...base, days: 3, label: 'Week' } });
    expect(screen.getByRole('region', { name: 'Week' })).toBeTruthy();
    expect(screen.getAllByRole('list')).toHaveLength(3);
    // 10:00 is two hours below 08:00.
    expect(button('plan').style.top).toBe('96px');
    expect(button('plan').style.height).toBe('46px');
    expect(button('plan').textContent).toContain('10:00 – 11:00');
  });

  test('overlapping events stand side by side', () => {
    render(WeekView, { props: { ...base, days: 1 } });
    expect(button('plan').getAttribute('style')).toContain('width: calc(50% - 4px)');
    expect(button('review').getAttribute('style')).toContain('inset-inline-start: calc(50% + 2px)');
  });

  test('Down moves an event by the step, Shift+Down moves its end, and the new time is said', async () => {
    const { component, container } = render(WeekView, { props: { ...base, days: 3 } });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(button('plan'), { key: 'ArrowDown' });
    expect(change.mock.calls[0][0].detail).toEqual({ id: 'plan', start: '2026-11-30T10:15', end: '2026-11-30T11:15' });
    await fireEvent.keyDown(button('plan'), { key: 'ArrowDown', shiftKey: true });
    expect(change.mock.calls[1][0].detail).toEqual({ id: 'plan', start: '2026-11-30T10:00', end: '2026-11-30T11:15' });
    expect(container.querySelector('[aria-live]').textContent).toContain('Plan');
  });

  test('Right moves an event a day; Left does so in right-to-left text', async () => {
    const { component } = render(WeekView, { props: { ...base, days: 3 } });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(button('plan'), { key: 'ArrowRight' });
    expect(change.mock.calls[0][0].detail.start).toBe('2026-12-01T10:00');
    cleanup();
    // The harness has no listener, so the spoken time tells where the event went.
    const { container } = render(DirHarness, { props: { component: WeekView, props: { ...base, days: 3 } } });
    await fireEvent.keyDown(button('plan'), { key: 'ArrowLeft' });
    expect(container.querySelector('[aria-live]').textContent).toContain('1 December');
  });

  test('an event stays inside the hours shown, and a read-only one does not move', async () => {
    const { component } = render(WeekView, { props: { ...base, days: 3 } });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(button('late'), { key: 'ArrowDown' });
    expect(change).not.toHaveBeenCalled();
    await fireEvent.keyDown(button('dentist'), { key: 'ArrowDown' });
    expect(change).not.toHaveBeenCalled();
    expect(button('dentist').getAttribute('aria-describedby')).toBeNull();
  });

  test('dragging an event an hour down moves it an hour; dragging its edge moves its end', async () => {
    const { component } = render(WeekView, { props: { ...base, days: 3 } });
    const change = vi.fn();
    component.$on('change', change);
    await pointer(button('plan'), 'pointerdown', { y: 100 });
    await pointer(window, 'pointermove', { y: 130 });
    await pointer(window, 'pointermove', { y: 148 });
    await pointer(window, 'pointerup', { y: 148 });
    expect(change.mock.calls[0][0].detail).toEqual({ id: 'plan', start: '2026-11-30T11:00', end: '2026-11-30T12:00' });
    await pointer(button('review').querySelector('[data-resize]'), 'pointerdown', { y: 200 });
    await pointer(window, 'pointermove', { y: 224 });
    await pointer(window, 'pointerup', { y: 224 });
    expect(change.mock.calls[1][0].detail).toEqual({
      id: 'review',
      start: '2026-11-30T10:30',
      end: '2026-11-30T12:00',
    });
  });

  test('a click selects, and the click that ends a drag does not', async () => {
    const { component } = render(WeekView, { props: { ...base, days: 3 } });
    const select = vi.fn();
    component.$on('select', select);
    await fireEvent.click(button('plan'));
    expect(select.mock.calls[0][0].detail.id).toBe('plan');
    await pointer(button('plan'), 'pointerdown', { y: 100 });
    await pointer(window, 'pointermove', { y: 160 });
    await pointer(window, 'pointerup', { y: 160 });
    await fireEvent.click(button('plan'));
    expect(select).toHaveBeenCalledTimes(1);
  });

  test("today's column carries the word and the current-time line", () => {
    const { container } = render(WeekView, { props: { ...base, days: 3, todayLabel: 'Today' } });
    expect(screen.getByText('Today')).toBeTruthy();
    const line = container.querySelector('.bg-danger[aria-hidden="true"]');
    // 12:00 is four hours below 08:00.
    expect(line.style.top).toBe('192px');
    expect(line.closest('[role="list"]').getAttribute('aria-label')).toContain('1 December');
  });
});

describe('Gantt', () => {
  const tasks = [
    { id: 'design', name: 'Design', start: '2026-11-23', end: '2026-11-27', progress: 0.6 },
    { id: 'build', name: 'Build', start: '2026-11-26', end: '2026-12-04', progress: 0.2 },
    { id: 'ship', name: 'Ship', start: '2026-12-07', end: '2026-12-07', readonly: true },
  ];
  const base = { tasks, from: '2026-11-22', to: '2026-12-10', today: '2026-11-29', locale: 'en-GB', dayWidth: 20 };
  const bar = (id) => document.querySelector(`[data-task="${id}"]`);

  test('a bar spans its days, both included, and says its dates and progress', () => {
    render(Gantt, base);
    expect(bar('design').style.width).toBe(`${5 * 20 - 2}px`);
    expect(bar('design').getAttribute('style')).toContain('inset-inline-start: 21px');
    expect(bar('design').getAttribute('aria-label')).toBe('Design, 23 November 2026 – 27 November 2026, 60% done');
    expect(bar('ship').getAttribute('aria-label')).toBe('Ship, 7 December 2026 – 7 December 2026');
  });

  test('the bars are one stop and the arrows walk the rows', async () => {
    render(Gantt, base);
    const bars = ['design', 'build', 'ship'].map(bar);
    expect(bars.map((item) => item.tabIndex)).toEqual([0, -1, -1]);
    bars[0].focus();
    await fireEvent.keyDown(bars[0], { key: 'ArrowDown' });
    await tick();
    expect(document.activeElement).toBe(bar('build'));
    await fireEvent.keyDown(bar('build'), { key: 'End' });
    await tick();
    expect(document.activeElement).toBe(bar('ship'));
  });

  test('editable, Right moves a task a day and Shift+Right moves its end', async () => {
    const { component } = render(Gantt, { ...base, editable: true });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(bar('design'), { key: 'ArrowRight' });
    expect(change.mock.calls[0][0].detail).toEqual({ id: 'design', start: '2026-11-24', end: '2026-11-28' });
    await fireEvent.keyDown(bar('design'), { key: 'ArrowRight', shiftKey: true });
    expect(change.mock.calls[1][0].detail).toEqual({ id: 'design', start: '2026-11-23', end: '2026-11-28' });
    await fireEvent.keyDown(bar('ship'), { key: 'ArrowRight' });
    expect(change).toHaveBeenCalledTimes(2);
  });

  test('not editable, the arrows only walk, and a drag does nothing', async () => {
    const { component } = render(Gantt, base);
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(bar('design'), { key: 'ArrowRight' });
    await pointer(bar('design'), 'pointerdown', { x: 0 });
    await pointer(window, 'pointermove', { x: 60 });
    await pointer(window, 'pointerup', { x: 60 });
    expect(change).not.toHaveBeenCalled();
  });

  test('a drag of three day widths moves a task three days', async () => {
    const { component } = render(Gantt, { ...base, editable: true });
    const change = vi.fn();
    component.$on('change', change);
    await pointer(bar('build'), 'pointerdown', { x: 100 });
    await pointer(window, 'pointermove', { x: 160 });
    await pointer(window, 'pointerup', { x: 160 });
    expect(change.mock.calls[0][0].detail).toEqual({ id: 'build', start: '2026-11-29', end: '2026-12-07' });
  });

  test('today is a line on every row, and a click selects', async () => {
    const { component, container } = render(Gantt, base);
    expect(container.querySelectorAll('.bg-danger[aria-hidden="true"]')).toHaveLength(3);
    const select = vi.fn();
    component.$on('select', select);
    await fireEvent.click(bar('build'));
    expect(select.mock.calls[0][0].detail.id).toBe('build');
  });

  test('the range defaults to a day either side of the tasks', () => {
    render(Gantt, { tasks, locale: 'en-GB', dayWidth: 20 });
    // The first task starts on the second day of the axis.
    expect(bar('design').getAttribute('style')).toContain('inset-inline-start: 21px');
    expect(toIsoDate(parseMoment('2026-11-22'))).toBe('2026-11-22');
  });
});

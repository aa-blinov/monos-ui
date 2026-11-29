import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import Meter from '../src/components/Meter.svelte';
import RangeSlider from '../src/components/RangeSlider.svelte';
import RelativeTime, { formatRelative } from '../src/components/RelativeTime.svelte';
import Table from '../src/components/Table.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const columns = [
  { key: 'title', label: 'Title' },
  { key: 'folder', label: 'Folder' },
  { key: 'words', label: 'Words', align: 'right' },
];
const rows = Array.from({ length: 1000 }, (_, index) => ({
  id: index,
  title: `Note ${index}`,
  folder: 'Work',
  words: index,
}));

describe('Table extensions', () => {
  test('virtual rows draw a window and keep the real row count spoken', () => {
    render(Table, { columns, rows, virtual: true, rowHeight: 40, height: 400, caption: 'Notes' });
    const table = screen.getByRole('table');
    expect(table.getAttribute('aria-rowcount')).toBe('1001');
    const drawn = screen.getAllByRole('row').filter((row) => row.getAttribute('aria-rowindex'));
    expect(drawn.length).toBeLessThan(30);
    expect(drawn[1].getAttribute('aria-rowindex')).toBe('2');
  });

  test('a column can be hidden from the columns menu, never the last one', async () => {
    const { component } = render(Table, { columns, rows: rows.slice(0, 3), columnsMenu: true });
    await fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await tick();
    // A checkbox is an inline row; the list stacks them, or the labels run together.
    expect(screen.getByRole('group', { name: 'Columns' }).className).toContain('flex-col');
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Folder' }));
    expect(screen.queryByRole('columnheader', { name: 'Folder' })).toBeNull();
    component.$set({ hiddenColumns: ['title', 'folder'] });
    await tick();
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Words' }));
    expect(screen.getByRole('columnheader', { name: /Words/ })).toBeTruthy();
  });

  test('a resizable header is a splitter the keyboard can move and reset', async () => {
    const { component } = render(Table, { columns, rows: rows.slice(0, 2), resizable: true });
    const resize = vi.fn();
    component.$on('resize', resize);
    const splitter = screen.getByRole('separator', { name: 'Resize Title' });
    await fireEvent.keyDown(splitter, { key: 'ArrowRight' });
    expect(resize).toHaveBeenCalled();
    expect(Number(splitter.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(64);
    const header = screen.getByRole('columnheader', { name: /Title/ });
    expect(header.style.width).not.toBe('');
    await fireEvent.keyDown(splitter, { key: 'Enter' });
    // The reset drops the stored width; the separator still reports where the
    // column stands, because a focusable separator has to carry a value.
    expect(header.style.width).toBe('');
    expect(splitter.getAttribute('aria-valuenow')).not.toBeNull();
  });
});

describe('RangeSlider', () => {
  test('two named thumbs that never cross and send both values', async () => {
    const { component, container } = render(RangeSlider, {
      label: 'Words',
      value: [20, 60],
      name: 'words',
      minDistance: 5,
    });
    const change = vi.fn();
    component.$on('input', (event) => change(event.detail));
    const low = screen.getByRole('slider', { name: 'Minimum' });
    const high = screen.getByRole('slider', { name: 'Maximum' });
    await fireEvent.input(low, { target: { value: '90' } });
    expect(change).toHaveBeenLastCalledWith([55, 60]);
    await fireEvent.input(high, { target: { value: '10' } });
    expect(change.mock.calls.at(-1)[0][1]).toBeGreaterThanOrEqual(60);
    expect(container.querySelector('input[name="words-min"]')).toBeTruthy();
    expect(container.querySelector('input[name="words-max"]')).toBeTruthy();
  });
});

describe('Meter', () => {
  test('is a meter with spoken words and the native band rule', () => {
    const { container } = render(Meter, {
      label: 'Storage',
      value: 92,
      low: 60,
      high: 85,
      optimum: 20,
      valueText: (v, m) => `${v} GB of ${m} GB`,
    });
    const meter = screen.getByRole('meter', { name: 'Storage' });
    expect(meter.getAttribute('aria-valuetext')).toBe('92 GB of 100 GB');
    expect(container.querySelector('.bg-danger')).toBeTruthy();
  });
});

describe('RelativeTime', () => {
  test('says a moment relative to now, with the exact moment kept', () => {
    const now = new Date('2026-11-28T12:00:00Z').getTime();
    expect(formatRelative(now - 3 * 60 * 1000, now, 'en')).toBe('3 minutes ago');
    expect(formatRelative(now - 24 * 3600 * 1000, now, 'en')).toBe('yesterday');
    expect(formatRelative(now + 2 * 24 * 3600 * 1000, now, 'en')).toBe('in 2 days');
    render(RelativeTime, { date: new Date(Date.now() - 90 * 1000), locale: 'en' });
    const time = document.querySelector('time');
    expect(time.textContent).toMatch(/minute/);
    expect(time.getAttribute('datetime')).toMatch(/Z$/);
    expect(time.getAttribute('title')).toBeTruthy();
  });
});

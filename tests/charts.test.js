import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import {
  arcPath,
  fitText,
  labelStep,
  makeFormatter,
  niceScale,
  seriesColor,
  seriesMarker,
  stepIndex,
  valueRange,
} from '../src/chart.js';
import BarChart from '../src/components/BarChart.svelte';
import DonutChart from '../src/components/DonutChart.svelte';
import Heatmap from '../src/components/Heatmap.svelte';
import LineChart from '../src/components/LineChart.svelte';
import ScatterChart from '../src/components/ScatterChart.svelte';
import Sparkline from '../src/components/Sparkline.svelte';
import Stat from '../src/components/Stat.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => cleanup());

const months = ['Jan', 'Feb', 'Mar', 'Apr'];

describe('chart maths', () => {
  test('a scale has round ends that hold every value', () => {
    expect(niceScale(0, 97, 5)).toEqual({ min: 0, max: 100, step: 20, ticks: [0, 20, 40, 60, 80, 100] });
    const small = niceScale(0.1, 0.7, 4);
    expect(small.ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
    const signed = niceScale(-5, 7, 4).ticks;
    expect(signed).toEqual([-5, 0, 5, 10]);
    expect(Object.is(signed[1], 0)).toBe(true);
  });

  test('a flat line still gets a span, so it sits mid-plot', () => {
    const flat = niceScale(5, 5, 4);
    expect(flat.min).toBeLessThan(5);
    expect(flat.max).toBeGreaterThan(5);
    expect(niceScale(0, 0, 4).max).toBeGreaterThan(0);
  });

  test('bars and areas measure from zero unless the host pins an end', () => {
    expect(valueRange([3, 8])).toEqual([0, 8]);
    expect(valueRange([3, 8], { zero: false })).toEqual([3, 8]);
    expect(valueRange([-4, 8])).toEqual([-4, 8]);
    expect(valueRange([3, 8], { max: 20 })).toEqual([0, 20]);
    expect(valueRange([null, Number.NaN])).toEqual([0, 1]);
  });

  test('series cycle through six colours and six shapes', () => {
    expect(seriesColor(0)).toBe('var(--ui-chart-1)');
    expect(seriesColor(6)).toBe('var(--ui-chart-1)');
    expect(seriesMarker(1)).toBe('square');
    expect(new Set([0, 1, 2, 3, 4, 5].map(seriesMarker)).size).toBe(6);
  });

  test('a whole ring is drawn as two arcs, a part as one', () => {
    const whole = arcPath(50, 50, 30, 40, 0, Math.PI * 2);
    expect(whole.match(/M/g)).toHaveLength(2);
    expect(arcPath(50, 50, 30, 40, 0, Math.PI / 2).match(/A/g)).toHaveLength(2);
    expect(arcPath(50, 50, 30, 40, 0, Math.PI / 2).startsWith('M50 10A')).toBe(true);
  });

  test('keys step like a slider and stop at the ends', () => {
    expect(stepIndex('ArrowRight', 2, 5)).toBe(3);
    expect(stepIndex('ArrowUp', 4, 5)).toBe(4);
    expect(stepIndex('ArrowLeft', 0, 5)).toBe(0);
    expect(stepIndex('Home', 3, 5)).toBe(0);
    expect(stepIndex('End', 0, 5)).toBe(4);
    expect(stepIndex('PageUp', 0, 40)).toBe(4);
    expect(stepIndex('Tab', 1, 5)).toBeNull();
  });

  test('labels thin out before they collide, and long ones are cut', () => {
    expect(labelStep(['Jan', 'Feb', 'Mar'], 600)).toBe(1);
    expect(
      labelStep(
        Array.from({ length: 60 }, (_, i) => `Day ${i}`),
        300,
      ),
    ).toBeGreaterThan(1);
    expect(fitText('Personal notes and journal', 60)).toMatch(/…$/);
    expect(fitText('Work', 60)).toBe('Work');
  });

  test('values use the locale unless the host formats them', () => {
    expect(makeFormatter(null, 'de-DE')(1234.5)).toBe('1.234,5');
    expect(makeFormatter((value) => `${value} GB`)(2)).toBe('2 GB');
    expect(makeFormatter(null, 'en-US')(null)).toBe('');
  });
});

describe('LineChart', () => {
  const series = [
    { name: 'Created', values: [4, 6, null, 9] },
    { name: 'Edited', values: [10, 12, 11, 15] },
  ];

  test('is one keyboard stop that speaks the values at a label, starting from the latest', async () => {
    render(LineChart, { label: 'Notes', labels: months, series, locale: 'en-US' });
    const chart = screen.getByRole('slider', { name: 'Notes' });
    expect(chart.tabIndex).toBe(0);
    expect(chart.getAttribute('aria-valuemax')).toBe('4');
    expect(chart.getAttribute('aria-valuetext')).toBe('Apr: Created 9, Edited 15');
    await fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(chart.getAttribute('aria-valuenow')).toBe('3');
    // A missing value is said, never skipped.
    expect(chart.getAttribute('aria-valuetext')).toBe('Mar: Created no value, Edited 11');
    await fireEvent.keyDown(chart, { key: 'Home' });
    expect(chart.getAttribute('aria-valuetext')).toBe('Jan: Created 4, Edited 10');
  });

  test('a focused chart shows the tooltip for its point', async () => {
    const { container } = render(LineChart, { label: 'Notes', labels: months, series, locale: 'en-US' });
    const chart = screen.getByRole('slider', { name: 'Notes' });
    await fireEvent.focus(chart);
    await fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    const tip = container.querySelector('.shadow-lift');
    expect(tip.textContent).toContain('Mar');
    expect(tip.textContent).toContain('11');
    await fireEvent.blur(chart);
    expect(container.querySelector('.shadow-lift')).toBeNull();
  });

  test('a null value breaks the line into two runs', () => {
    const { container } = render(LineChart, { label: 'Notes', labels: months, series });
    const lines = [...container.querySelectorAll('svg path[fill="none"]')];
    expect(lines).toHaveLength(2);
    expect(lines[0].getAttribute('d').match(/M/g)).toHaveLength(2);
    expect(lines[1].getAttribute('d').match(/M/g)).toHaveLength(1);
  });

  test('a hidden table holds every number, and the picture is hidden', () => {
    const { container } = render(LineChart, {
      label: 'Notes',
      labelsHeading: 'Month',
      labels: months,
      series,
      locale: 'en-US',
    });
    const table = screen.getByRole('table', { name: 'Notes' });
    expect(table.parentElement.classList.contains('sr-only')).toBe(true);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Month', 'Created', 'Edited']);
    const march = within(table).getByRole('rowheader', { name: 'Mar' }).closest('tr');
    expect(march.textContent).toContain('no value');
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  test('without a labels heading the table corner is a plain cell, not an empty header', () => {
    render(LineChart, { label: 'Notes', labels: months, series });
    const table = screen.getByRole('table', { name: 'Notes' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Created', 'Edited']);
    expect(table.querySelector('thead tr').firstElementChild.tagName).toBe('TD');
  });

  test('two series get a legend with a marker shape each; one series does not', () => {
    const { container, component } = render(LineChart, { label: 'Notes', labels: months, series });
    const legend = container.querySelector('ul[aria-hidden="true"]');
    expect(legend.textContent).toContain('Created');
    const shapes = [...legend.querySelectorAll('path')].map((path) => path.getAttribute('d'));
    expect(new Set(shapes).size).toBe(2);
    component.$set({ series: [series[1]] });
    return tick().then(() => expect(container.querySelector('ul[aria-hidden="true"]')).toBeNull());
  });

  test('an area fills from zero', () => {
    const { container } = render(LineChart, {
      label: 'Storage',
      labels: months,
      series: [{ name: 'GB', values: [5, 6, 7, 8] }],
      area: true,
    });
    const fill = container.querySelector('svg path[style*="opacity: 0.12"]');
    expect(fill).toBeTruthy();
    // The value axis starts at zero, so its lowest tick reads 0.
    expect([...container.querySelectorAll('svg text')].some((text) => text.textContent === '0')).toBe(true);
  });

  test('Enter selects the point under the keyboard', async () => {
    const { component } = render(LineChart, { label: 'Notes', labels: months, series });
    const select = vi.fn();
    component.$on('select', select);
    const chart = screen.getByRole('slider', { name: 'Notes' });
    await fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    await fireEvent.keyDown(chart, { key: 'Enter' });
    expect(select.mock.calls[0][0].detail).toEqual({ index: 2, label: 'Mar' });
  });

  test('no data shows the empty words and no keyboard stop', () => {
    render(LineChart, { label: 'Notes', labels: [], series: [], emptyLabel: 'Nothing yet' });
    expect(screen.getByText('Nothing yet')).toBeTruthy();
    expect(screen.queryByRole('slider')).toBeNull();
  });
});

describe('BarChart', () => {
  const series = [
    { name: 'Writing', values: [12, 15, 9] },
    { name: 'Review', values: [5, null, 8] },
  ];
  const labels = ['W1', 'W2', 'W3'];
  const bars = (container) => [...container.querySelectorAll('svg rect[style*="--ui-chart"]')];

  test('side by side, one bar per value', () => {
    const { container } = render(BarChart, { label: 'Hours', labels, series });
    expect(bars(container)).toHaveLength(5);
  });

  test('stacked, the parts of a bar add up to its total', () => {
    const { container } = render(BarChart, {
      label: 'Hours',
      labels: ['W1'],
      series: [
        { name: 'A', values: [30] },
        { name: 'B', values: [10] },
      ],
      stacked: true,
      max: 40,
    });
    const [a, b] = bars(container).map((bar) => Number(bar.getAttribute('height')));
    expect(a / b).toBeCloseTo(3, 1);
    expect(Number(bars(container)[1].getAttribute('y')) + b).toBeCloseTo(
      Number(bars(container)[0].getAttribute('y')),
      1,
    );
  });

  test('a negative bar hangs below zero', () => {
    const { container } = render(BarChart, {
      label: 'Net',
      labels: ['W1', 'W2'],
      series: [{ name: 'Net', values: [4, -4] }],
    });
    const [up, down] = bars(container);
    expect(Number(down.getAttribute('y'))).toBeCloseTo(
      Number(up.getAttribute('y')) + Number(up.getAttribute('height')),
      0,
    );
  });

  test('horizontal bars list top to bottom, so Down goes forward', async () => {
    render(BarChart, { label: 'Folders', labels, series, orientation: 'horizontal', locale: 'en-US' });
    const chart = screen.getByRole('slider', { name: 'Folders' });
    await fireEvent.keyDown(chart, { key: 'Home' });
    await fireEvent.keyDown(chart, { key: 'ArrowDown' });
    expect(chart.getAttribute('aria-valuetext')).toBe('W2: Writing 15, Review no value');
  });

  test('the plot reads left to right in a right-to-left page', () => {
    render(DirHarness, { props: { component: BarChart, props: { label: 'Hours', labels, series } } });
    expect(screen.getByRole('slider', { name: 'Hours' }).getAttribute('dir')).toBe('ltr');
  });
});

describe('DonutChart', () => {
  const items = [
    { label: 'Writing', value: 6 },
    { label: 'Reading', value: 3 },
    { label: 'Nothing', value: 0 },
    { label: 'Other', value: 1 },
  ];

  test('draws a part per non-zero value and the total in the middle', () => {
    const { container } = render(DonutChart, { label: 'Time', items, locale: 'en-US', centerLabel: 'Hours' });
    expect(container.querySelectorAll('svg path')).toHaveLength(3);
    const chart = screen.getByRole('slider', { name: 'Time' });
    expect(chart.textContent).toContain('Hours');
    expect(chart.textContent).toContain('10');
  });

  test('the arrows step through the parts and speak the share', async () => {
    render(DonutChart, { label: 'Time', items, locale: 'en-US' });
    const chart = screen.getByRole('slider', { name: 'Time' });
    expect(chart.getAttribute('aria-valuetext')).toBe('Writing: 6, 60%');
    await fireEvent.focus(chart);
    await fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(chart.getAttribute('aria-valuetext')).toBe('Reading: 3, 30%');
    // The middle names the part in focus instead of the total.
    expect(chart.textContent).toContain('Reading');
    expect(chart.textContent).toContain('30%');
  });

  test('the table lists value and share for each part', () => {
    render(DonutChart, { label: 'Time', items, locale: 'en-US', valueHeading: 'Hours', shareHeading: 'Share' });
    const table = screen.getByRole('table', { name: 'Time' });
    expect(within(table).getByRole('rowheader', { name: 'Other' }).closest('tr').textContent).toContain('10%');
  });

  test('a click on a part selects it', async () => {
    const { component, container } = render(DonutChart, { label: 'Time', items });
    const select = vi.fn();
    component.$on('select', select);
    await fireEvent.click(container.querySelectorAll('svg path')[1]);
    expect(select.mock.calls[0][0].detail.item.label).toBe('Reading');
  });

  test('a whole of zero is empty', () => {
    render(DonutChart, { label: 'Time', items: [{ label: 'A', value: 0 }] });
    expect(screen.getByText('No data')).toBeTruthy();
  });
});

describe('Heatmap', () => {
  const rows = ['Mon', 'Tue'];
  const columns = ['8', '10', '12'];
  const values = [
    [1, 5, 9],
    [2, null, 4],
  ];

  test('is a named grid with one stop and a value in every cell', () => {
    render(Heatmap, { label: 'Edits', rows, columns, values, locale: 'en-US' });
    const grid = screen.getByRole('grid', { name: 'Edits' });
    const cells = within(grid).getAllByRole('gridcell');
    expect(cells).toHaveLength(6);
    expect(cells.filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
    expect(cells[2].textContent).toBe('9');
    expect(cells[4].textContent).toBe('no value');
    expect(cells[4].className).toContain('border-dashed');
  });

  test('arrows, Home, End and Ctrl+Home move between cells', async () => {
    render(Heatmap, { label: 'Edits', rows, columns, values });
    const cell = (r, c) => document.querySelector(`[data-cell="${r}-${c}"]`);
    cell(0, 0).focus();
    await fireEvent.keyDown(cell(0, 0), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell(0, 1));
    await fireEvent.keyDown(cell(0, 1), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell(1, 1));
    await fireEvent.keyDown(cell(1, 1), { key: 'End' });
    expect(document.activeElement).toBe(cell(1, 2));
    await fireEvent.keyDown(cell(1, 2), { key: 'Home', ctrlKey: true });
    expect(document.activeElement).toBe(cell(0, 0));
    await tick();
    expect(cell(0, 0).tabIndex).toBe(0);
    expect(cell(1, 2).tabIndex).toBe(-1);
  });

  test('in right-to-left text the left arrow moves forward', async () => {
    render(DirHarness, { props: { component: Heatmap, props: { label: 'Edits', rows, columns, values } } });
    const first = document.querySelector('[data-cell="0-0"]');
    first.focus();
    await fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(document.querySelector('[data-cell="0-1"]'));
  });

  test('the faintest value still shades its cell, and the shades rise with the value', () => {
    render(Heatmap, { label: 'Edits', rows, columns, values });
    const shade = (r, c) => Number(document.querySelector(`[data-cell="${r}-${c}"]`).dataset.shade);
    expect(shade(0, 0)).toBeGreaterThan(0);
    expect(shade(0, 1)).toBeGreaterThan(shade(0, 0));
    expect(shade(0, 2)).toBe(100);
  });

  test('hidden column headings stay in the table', () => {
    render(Heatmap, { label: 'Edits', rows, columns, values, columnStep: 2 });
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent.trim())).toEqual(['8', '10', '12']);
    expect(headers[1].querySelector('.sr-only')).toBeTruthy();
  });

  test('Enter selects the cell in focus', async () => {
    const { component } = render(Heatmap, { label: 'Edits', rows, columns, values });
    const select = vi.fn();
    component.$on('select', select);
    const cell = document.querySelector('[data-cell="1-2"]');
    await fireEvent.keyDown(cell, { key: 'Enter' });
    expect(select.mock.calls[0][0].detail).toEqual({ row: 1, column: 2, value: 4 });
  });
});

describe('Sparkline', () => {
  const lineOf = (container) => container.querySelector('svg path[fill="none"]');

  test('is one image named by its label and a summary of the run', () => {
    render(Sparkline, { label: 'Signups', values: [12, 9, 20, 18], locale: 'en-US' });
    const image = screen.getByRole('img', { name: 'Signups: from 12 to 18, low 9, high 20' });
    expect(image.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  test('the summary words and the digits follow the props', () => {
    render(Sparkline, {
      label: 'Umsatz',
      values: [1234.5, 2000],
      locale: 'de-DE',
      fromLabel: 'von',
      toLabel: 'bis',
      lowLabel: 'min.',
      highLabel: 'max.',
    });
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Umsatz: von 1.234,5 bis 2.000, min. 1.234,5, max. 2.000',
    );
  });

  test('a gap breaks the line, and a lone value between gaps is still drawn', () => {
    const { container } = render(Sparkline, { label: 'Load', values: [3, 4, null, 6, NaN, 2, 5], dot: false });
    expect(lineOf(container).getAttribute('d').match(/M/g)).toHaveLength(2);
    // The 6 stands alone, so it gets a dot of its own.
    expect(container.querySelectorAll('svg circle')).toHaveLength(1);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Load: from 3 to 5, low 2, high 6');
  });

  test('flat, single, negative and empty runs all draw inside the box', () => {
    const flat = render(Sparkline, { label: 'Flat', values: [5, 5, 5] });
    const ys = lineOf(flat.container)
      .getAttribute('d')
      .match(/[\d.]+(?=L|$)/g);
    // A flat run sits mid-height rather than on an edge.
    const height = Number(flat.container.querySelector('svg').getAttribute('viewBox').split(' ')[3]);
    expect(new Set(ys).size).toBe(1);
    expect(Number(ys[0])).toBeCloseTo(height / 2, 0);
    cleanup();

    const single = render(Sparkline, { label: 'One', values: [7] });
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('One: 7');
    expect(single.container.querySelectorAll('svg circle')).toHaveLength(1);
    cleanup();

    const negative = render(Sparkline, { label: 'Net', values: [-4, 2, -1], locale: 'en-US' });
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Net: from -4 to -1, low -4, high 2');
    for (const n of lineOf(negative.container)
      .getAttribute('d')
      .match(/-?[\d.]+/g)
      .map(Number)) {
      expect(n).toBeGreaterThanOrEqual(0);
    }
    cleanup();

    const empty = render(Sparkline, { label: 'Nothing', values: [null, undefined] });
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Nothing: No data');
    expect(empty.container.querySelector('svg path')).toBeNull();
  });

  test('an area, the last-point dot and the high and low marks are each optional', () => {
    const { container } = render(Sparkline, { label: 'Load', values: [3, 8, 1, 4], area: true, extremes: true });
    expect(container.querySelector('svg path:not([fill="none"])')).toBeTruthy();
    // Last point, highest and lowest.
    expect(container.querySelectorAll('svg circle')).toHaveLength(3);
  });

  test('the tone picks a theme colour, never a literal one', () => {
    const { container } = render(Sparkline, { label: 'Errors', values: [1, 2], tone: 'danger' });
    expect(container.querySelector('[role="img"]').getAttribute('style')).toContain('var(--ui-danger-text)');
  });

  test('without a label it is decoration and hidden', () => {
    const { container } = render(Sparkline, { values: [1, 2] });
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.firstElementChild.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('ScatterChart', () => {
  const series = [
    {
      name: 'Notes',
      points: [
        { x: 120, y: 3, label: 'Draft' },
        { x: 40, y: 9 },
        { x: 300, y: 5 },
      ],
    },
    {
      name: 'Tasks',
      points: [
        { x: 80, y: 1 },
        { x: null, y: 4 },
      ],
    },
  ];

  test('is one keyboard stop that walks the points from left to right', async () => {
    render(ScatterChart, { label: 'Length and edits', series, xLabel: 'Words', yLabel: 'Edits', locale: 'en-US' });
    const chart = screen.getByRole('slider', { name: 'Length and edits' });
    expect(chart.tabIndex).toBe(0);
    // A point without both numbers is not a point.
    expect(chart.getAttribute('aria-valuemax')).toBe('4');
    expect(chart.getAttribute('aria-valuetext')).toBe('Notes: Words 40, Edits 9');
    await fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(chart.getAttribute('aria-valuetext')).toBe('Tasks: Words 80, Edits 1');
    await fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(chart.getAttribute('aria-valuetext')).toBe('Draft, Notes: Words 120, Edits 3');
    await fireEvent.keyDown(chart, { key: 'End' });
    expect(chart.getAttribute('aria-valuenow')).toBe('4');
    await fireEvent.keyDown(chart, { key: 'Home' });
    expect(chart.getAttribute('aria-valuenow')).toBe('1');
  });

  test('both axes are round, and every series has its own marker', () => {
    const { container } = render(ScatterChart, { label: 'L', series, locale: 'en-US' });
    const ticks = [...container.querySelectorAll('svg text')].map((node) => node.textContent);
    expect(ticks).toContain('0');
    expect(ticks).toContain('300');
    const marks = [...container.querySelectorAll('svg path[data-series]')];
    expect(marks).toHaveLength(4);
    expect(new Set(marks.filter((m) => m.dataset.series === '0').map((m) => m.getAttribute('style'))).size).toBe(1);
    expect(marks.find((m) => m.dataset.series === '1').getAttribute('style')).toContain('var(--ui-chart-2)');
  });

  test('a focused chart shows the tooltip for its point', async () => {
    const { container } = render(ScatterChart, { label: 'L', series, xLabel: 'Words', locale: 'en-US' });
    const chart = screen.getByRole('slider');
    await fireEvent.focus(chart);
    await fireEvent.keyDown(chart, { key: 'End' });
    const tip = container.querySelector('.shadow-lift');
    expect(tip.textContent).toContain('Notes');
    expect(tip.textContent).toContain('Words');
    expect(tip.textContent).toContain('300');
    await fireEvent.blur(chart);
    expect(container.querySelector('.shadow-lift')).toBeNull();
  });

  test('a hidden table lists every point with its series', () => {
    const { container } = render(ScatterChart, {
      label: 'L',
      series,
      xLabel: 'Words',
      yLabel: 'Edits',
      locale: 'en-US',
    });
    const table = container.querySelector('.sr-only table');
    const heads = [...table.querySelectorAll('thead th')].map((node) => node.textContent);
    expect(heads).toEqual(['Series', 'Point', 'Words', 'Edits']);
    const rows = [...table.querySelectorAll('tbody tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    );
    expect(rows).toEqual([
      ['Notes', 'Draft', '120', '3'],
      ['Notes', '', '40', '9'],
      ['Notes', '', '300', '5'],
      ['Tasks', '', '80', '1'],
    ]);
  });

  test('two series get a legend, Enter selects the point, and the plot reads left to right', async () => {
    const { container } = render(DirHarness, { props: { component: ScatterChart, props: { label: 'L', series } } });
    expect(container.querySelector('ul[aria-hidden="true"]').textContent).toContain('Tasks');
    expect(screen.getByRole('slider').getAttribute('dir')).toBe('ltr');
    cleanup();

    const onSelect = vi.fn();
    const own = render(ScatterChart, { label: 'L', series });
    own.component.$on('select', (event) => onSelect(event.detail));
    await fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith({ series: 0, index: 1, point: { x: 40, y: 9 } });
  });

  test('no points shows the empty words and no keyboard stop', () => {
    render(ScatterChart, { label: 'L', series: [{ name: 'A', points: [{ x: 'a', y: 1 }] }] });
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByText('No data')).toBeTruthy();
  });
});

describe('Stat', () => {
  test('its sparkline is the kit Sparkline, hidden and in the delta tone', () => {
    const { container } = render(Stat, { label: 'Words', value: '9.4k', spark: [1, 4, null, 8], delta: 3 });
    const spark = container.querySelector('.text-success-text [aria-hidden="true"] svg');
    expect(spark).toBeTruthy();
    expect(spark.querySelector('path[fill="none"]').getAttribute('d').match(/M/g)).toHaveLength(1);
  });
});

describe('chart review fixes', () => {
  const inRange = [
    {
      name: 'A',
      points: [
        { x: 10, y: 1 },
        { x: 50, y: 5 },
        { x: 500, y: 2 },
        { x: 20, y: 90 },
      ],
    },
  ];

  test('a scatter point outside a pinned range is not drawn or reachable, but stays in the table', async () => {
    const { container } = render(ScatterChart, { label: 'L', series: inRange, xMax: 100, yMax: 10, locale: 'en-US' });
    expect(container.querySelectorAll('svg path[data-series]')).toHaveLength(2);
    const chart = screen.getByRole('slider');
    expect(chart.getAttribute('aria-valuemax')).toBe('2');
    await fireEvent.keyDown(chart, { key: 'End' });
    expect(chart.getAttribute('aria-valuetext')).toBe('A: x 50, y 5');
    expect(container.querySelectorAll('.sr-only tbody tr')).toHaveLength(4);
    // The marks are clipped to the plot, so a large marker cannot spill past an axis.
    const clip = container.querySelector('svg clipPath');
    expect(clip).toBeTruthy();
    expect(container.querySelector(`[clip-path="url(#${clip.id})"]`)).toBeTruthy();
  });

  test('a pinned lower end above every value keeps the axis from that end upward', () => {
    const { container } = render(ScatterChart, {
      label: 'L',
      series: [
        {
          name: 'A',
          points: [
            { x: 1, y: 60 },
            { x: 2, y: 5 },
          ],
        },
      ],
      yMin: 50,
      locale: 'en-US',
    });
    const ticks = [...container.querySelectorAll('svg text[dy]')].map((node) => Number(node.textContent));
    expect(Math.min(...ticks)).toBe(50);
    expect(Math.max(...ticks)).toBeGreaterThan(50);
    expect(screen.getByRole('slider').getAttribute('aria-valuemax')).toBe('1');
  });

  test('with every point outside a pinned range the chart is empty, and the table keeps them', () => {
    const { container } = render(ScatterChart, {
      label: 'L',
      series: [{ name: 'A', points: [{ x: 1, y: 60 }] }],
      yMin: 100,
    });
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByText('No data')).toBeTruthy();
    expect(container.querySelectorAll('.sr-only tbody tr')).toHaveLength(1);
  });

  test('a scatter chart tolerates a missing series and a null entry', () => {
    render(ScatterChart, { label: 'L', series: null });
    expect(screen.getByText('No data')).toBeTruthy();
    cleanup();
    const { container } = render(ScatterChart, {
      label: 'L',
      series: [null, { name: 'B', points: [{ x: 1, y: 2 }] }, { name: 'C', points: [{ x: 2, y: 3 }] }],
    });
    expect(container.querySelectorAll('svg path[data-series]')).toHaveLength(2);
    expect(container.querySelector('ul[aria-hidden="true"]').textContent).not.toContain('undefined');
  });

  test.each([
    [
      'ScatterChart',
      ScatterChart,
      {
        label: 'L',
        series: [
          {
            name: 'A',
            points: [
              { x: 1, y: 1 },
              { x: 2, y: 2 },
              { x: 3, y: 3 },
            ],
          },
        ],
      },
      { series: [{ name: 'A', points: [{ x: 1, y: 1 }] }] },
    ],
    [
      'LineChart',
      LineChart,
      { label: 'L', labels: ['a', 'b', 'c'], series: [{ name: 'A', values: [1, 2, 3] }] },
      { labels: ['a'], series: [{ name: 'A', values: [1] }] },
    ],
  ])('%s keeps its keyboard point inside fewer points', async (_, Component, props, fewer) => {
    const { component } = render(Component, { props });
    const chart = screen.getByRole('slider');
    await fireEvent.keyDown(chart, { key: 'End' });
    await fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(chart.getAttribute('aria-valuenow')).toBe('2');
    component.$set(fewer);
    await tick();
    const now = screen.getByRole('slider');
    expect(Number(now.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(Number(now.getAttribute('aria-valuemax')));
    expect(now.getAttribute('aria-valuetext')).not.toBe('');
  });

  test('a sparkline with a size in pixels draws in that box before it is measured', () => {
    const { container } = render(Sparkline, { label: 'L', values: [1, 3, 2], width: 80, height: 24 });
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 80 24');
    expect(svg.querySelector('path[fill="none"]').getAttribute('vector-effect')).toBe('non-scaling-stroke');
  });
});

import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import Calendar from '../src/components/Calendar.svelte';
import DatePicker from '../src/components/DatePicker.svelte';
import Combobox from '../src/components/Combobox.svelte';
import PinInput from '../src/components/PinInput.svelte';
import CodeBlock from '../src/components/CodeBlock.svelte';
import CommandPalette from '../src/components/CommandPalette.svelte';
import CopyButton from '../src/components/CopyButton.svelte';
import DateRangePicker from '../src/components/DateRangePicker.svelte';
import NumberField from '../src/components/NumberField.svelte';
import TimePicker from '../src/components/TimePicker.svelte';
import Toggle from '../src/components/Toggle.svelte';
import ToggleGroup from '../src/components/ToggleGroup.svelte';
import TreeView from '../src/components/TreeView.svelte';
import { fuzzyMatch, markRanges, parseShortcut, placeAtPoint } from '../src/floating.js';
import DeskHarness from './fixtures/DeskHarness.svelte';
import TabsPanelHarness from './fixtures/TabsPanelHarness.svelte';
import TagFocusHarness from './fixtures/TagFocusHarness.svelte';
import OverlayStackHarness from './fixtures/OverlayStackHarness.svelte';
import ContextMenuGroupsHarness from './fixtures/ContextMenuGroupsHarness.svelte';
import ToolbarDisabledHarness from './fixtures/ToolbarDisabledHarness.svelte';
import CommandPaletteFooterHarness from './fixtures/CommandPaletteFooterHarness.svelte';
import FileUpload from '../src/components/FileUpload.svelte';
import TagInput from '../src/components/TagInput.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('floating helpers', () => {
  test('fuzzy matching prefers a substring and marks scattered letters', () => {
    expect(fuzzyMatch('side', 'Toggle sidebar').ranges).toEqual([[7, 11]]);
    const loose = fuzzyMatch('tgsb', 'Toggle sidebar');
    expect(loose.score).toBeGreaterThan(0);
    expect(fuzzyMatch('zz', 'Toggle sidebar')).toBeNull();
    expect(fuzzyMatch('side', 'Toggle sidebar').score).toBeGreaterThan(loose.score);
    expect(markRanges('abc', [[1, 2]])).toEqual([
      { text: 'a', mark: false },
      { text: 'b', mark: true },
      { text: 'c', mark: false },
    ]);
  });

  test('a shortcut matcher reads mod as Control off a Mac', () => {
    const match = parseShortcut('ctrl+k');
    expect(match({ key: 'k', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false })).toBe(true);
    expect(match({ key: 'k', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false })).toBe(false);
  });

  test('a menu placed at the edge of the window opens back towards it', () => {
    const place = placeAtPoint(window.innerWidth - 10, window.innerHeight - 10, 200, 100);
    expect(place.left + 200).toBeLessThanOrEqual(window.innerWidth);
    expect(place.top + 100).toBeLessThanOrEqual(window.innerHeight);
  });
});

describe('CommandPalette', () => {
  const items = [
    { value: 'new', label: 'New note', group: 'Notes' },
    { value: 'sidebar', label: 'Toggle sidebar', group: 'View' },
    { value: 'sync', label: 'Sync', group: 'Desk', disabled: true },
  ];

  test('filters loosely, moves with the arrows and runs with Enter', async () => {
    const { component } = render(CommandPalette, { open: true, items });
    const select = vi.fn();
    component.$on('select', select);
    const input = screen.getByRole('combobox');
    await fireEvent.input(input, { target: { value: 'tgsb' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(select.mock.calls[0][0].detail.value).toBe('sidebar');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('skips a disabled command and names the active row', async () => {
    render(CommandPalette, { open: true, items });
    const input = screen.getByRole('combobox');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    const active = document.getElementById(input.getAttribute('aria-activedescendant'));
    expect(active.textContent).toContain('New note');
  });

  test('opens from its hotkey and says when nothing matches', async () => {
    render(CommandPalette, { items, hotkey: 'ctrl+k', emptyLabel: 'No match' });
    await fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const input = screen.getByRole('combobox');
    await fireEvent.input(input, { target: { value: 'qqq' } });
    // The empty result is announced, not only drawn.
    expect(screen.getByRole('status').textContent).toBe('No match');
  });

  test('keeps Tab and Escape inside the palette when the footer is interactive', async () => {
    render(CommandPaletteFooterHarness, { palette: true, modal: true });
    await tick();
    const input = screen.getByRole('combobox', { name: 'Command palette' });
    const footer = screen.getByRole('button', { name: 'Footer action' });
    footer.focus();
    await fireEvent.keyDown(footer, { key: 'Tab' });
    expect(document.activeElement).toBe(input);
    await fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(footer);
    await fireEvent.keyDown(footer, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Underlying' })).toBeTruthy();
  });
});

describe('TreeView', () => {
  const items = [
    { id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Apple' }] },
    { id: 'b', label: 'Beta' },
  ];

  test('opens, steps in, selects and walks back to the parent', async () => {
    const { component } = render(TreeView, { items, label: 'Files' });
    const select = vi.fn();
    component.$on('select', select);
    const alpha = screen.getByRole('treeitem', { name: 'Alpha' });
    expect(alpha.getAttribute('aria-expanded')).toBe('false');
    expect(alpha.tabIndex).toBe(0);
    await fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    expect(alpha.getAttribute('aria-expanded')).toBe('true');
    await fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    await tick();
    const apple = screen.getByRole('treeitem', { name: 'Apple' });
    expect(document.activeElement).toBe(apple);
    expect(apple.getAttribute('aria-level')).toBe('2');
    await fireEvent.keyDown(apple, { key: 'Enter' });
    expect(select.mock.calls[0][0].detail.id).toBe('a1');
    await fireEvent.keyDown(apple, { key: 'ArrowLeft' });
    await tick();
    expect(document.activeElement).toBe(alpha);
  });

  test('typing a letter jumps to the matching row', async () => {
    render(TreeView, { items });
    await fireEvent.keyDown(screen.getByRole('treeitem', { name: 'Alpha' }), { key: 'b' });
    await tick();
    expect(document.activeElement.textContent).toContain('Beta');
  });
});

describe('ContextMenu', () => {
  test('opens at the pointer, runs an item and closes', async () => {
    render(DeskHarness);
    await fireEvent.contextMenu(screen.getByTestId('card'), { clientX: 20, clientY: 20 });
    const menu = await screen.findByRole('menu', { name: 'Card actions' });
    expect(menu).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Move to' }).getAttribute('aria-haspopup')).toBe('menu');
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(screen.getByTestId('picked').textContent).toBe('rename');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('opens from Shift+F10 and a submenu from ArrowRight', async () => {
    render(DeskHarness);
    await fireEvent.keyDown(screen.getByTestId('card'), { key: 'F10', shiftKey: true });
    const move = await screen.findByRole('menuitem', { name: 'Move to' });
    move.focus();
    await fireEvent.keyDown(move, { key: 'ArrowRight' });
    await tick();
    await tick();
    expect(screen.getByRole('menu', { name: 'Move to' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Work' }));
    expect(screen.getByTestId('picked').textContent).toBe('move:work');
  });
});

describe('Toolbar', () => {
  test('keeps one tab stop and moves with the arrows', async () => {
    render(DeskHarness);
    await tick();
    const [one, two, three] = ['One', 'Two', 'Three'].map((name) => screen.getByRole('button', { name }));
    expect([one, two, three].map((button) => button.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    one.focus();
    await fireEvent.keyDown(one, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(three);
    expect(three.getAttribute('tabindex')).toBe('0');
    expect(one.getAttribute('tabindex')).toBe('-1');
  });
});

describe('SplitPane', () => {
  test('is a window splitter: arrows resize, Enter collapses and restores', async () => {
    render(DeskHarness);
    const handle = screen.getByRole('separator', { name: 'Sidebar' });
    expect(handle.getAttribute('aria-valuenow')).toBe('30');
    await fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(screen.getByTestId('size').textContent).toBe('32');
    await fireEvent.keyDown(handle, { key: 'End' });
    expect(screen.getByTestId('size').textContent).toBe('80');
    await fireEvent.keyDown(handle, { key: 'Enter' });
    expect(screen.getByTestId('size').textContent).toBe('0');
    await fireEvent.keyDown(handle, { key: 'Enter' });
    expect(screen.getByTestId('size').textContent).toBe('80');
  });
});

describe('NumberField', () => {
  test('steps, clamps and rounds what was typed', async () => {
    const { component } = render(NumberField, { label: 'Size', value: 9, min: 0, max: 10, step: 0.5 });
    const change = vi.fn();
    component.$on('change', change);
    const field = screen.getByRole('spinbutton', { name: 'Size' });
    await fireEvent.focus(field);
    await fireEvent.keyDown(field, { key: 'ArrowUp' });
    await fireEvent.keyDown(field, { key: 'ArrowUp' });
    await fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.getAttribute('aria-valuenow')).toBe('10');
    await fireEvent.input(field, { target: { value: '3,3' } });
    await fireEvent.blur(field);
    expect(field.getAttribute('aria-valuenow')).toBe('3.5');
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: 3.5 }));
    expect(screen.getByRole('button', { name: 'Increase' }).disabled).toBe(false);
  });

  test('an empty field is null', async () => {
    render(NumberField, { label: 'Count', value: 4 });
    const field = screen.getByRole('spinbutton', { name: 'Count' });
    await fireEvent.focus(field);
    await fireEvent.input(field, { target: { value: '' } });
    await fireEvent.blur(field);
    expect(field.getAttribute('aria-valuenow')).toBeNull();
  });
});

describe('Toggle and ToggleGroup', () => {
  test('a toggle reports pressed without changing its name', async () => {
    render(Toggle, { label: 'Bold', iconOnly: true });
    const button = screen.getByRole('button', { name: 'Bold' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  test('a multiple group collects values; a single group keeps one', async () => {
    const options = [
      { value: 'b', label: 'Bold' },
      { value: 'i', label: 'Italic' },
    ];
    const { component } = render(ToggleGroup, { options, type: 'multiple', label: 'Style' });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Italic' }));
    expect(change.mock.calls.at(-1)[0].detail.value).toEqual(['b', 'i']);
    cleanup();
    render(ToggleGroup, { options, value: 'b', label: 'Align' });
    await fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.keyDown(screen.getByRole('button', { name: 'Bold' }), { key: 'ArrowRight' });
    await tick();
    expect(document.activeElement.textContent).toContain('Italic');
  });

  test('a selected text option keeps ink on the accent tint', () => {
    render(ToggleGroup, {
      options: [
        { value: 'b', label: 'Bold' },
        { value: 'i', label: 'Italic' },
      ],
      value: 'b',
      label: 'Style',
    });
    const selected = screen.getByRole('button', { name: 'Bold' });
    expect(selected.className).toContain('text-ink');
    expect(selected.className).not.toContain('text-accent-text');
    expect(selected.className).toContain('var(--ui-accent)');
  });
});

describe('Calendar and DateRangePicker', () => {
  test('a range takes a start, previews nothing extra and orders a backwards end', async () => {
    const { component } = render(Calendar, { mode: 'range', month: '2026-03', locale: 'en-US' });
    const change = vi.fn();
    component.$on('change', change);
    const day = (n) => document.querySelector(`[data-date="2026-03-${String(n).padStart(2, '0')}"]`);
    await fireEvent.click(day(12));
    await fireEvent.click(day(5));
    expect(change.mock.calls.at(-1)[0].detail).toEqual({ start: '2026-03-05', end: '2026-03-12' });
    expect(day(8).closest('td').className).toContain('bg-surface-2');
  });

  test('min, max and marks shape the grid; PageDown turns the month', async () => {
    render(Calendar, { value: '2026-03-10', min: '2026-03-03', marks: ['2026-03-10'], locale: 'en-US' });
    const day = (iso) => document.querySelector(`[data-date="${iso}"]`);
    // A day outside the range stays focusable for the arrows but cannot be chosen.
    expect(day('2026-03-02').getAttribute('aria-disabled')).toBe('true');
    await fireEvent.click(day('2026-03-02'));
    expect(day('2026-03-02').closest('td').getAttribute('aria-selected')).toBeNull();
    expect(day('2026-03-10').querySelector('span')).toBeTruthy();
    expect(day('2026-03-10').getAttribute('aria-label')).toMatch(/, marked$/);
    await fireEvent.keyDown(day('2026-03-10'), { key: 'PageDown' });
    await tick();
    expect(document.activeElement.dataset.date).toBe('2026-04-10');
  });

  test('the range field shows both ends', () => {
    render(DateRangePicker, { label: 'Trip', value: { start: '2026-03-05', end: '2026-03-12' }, locale: 'en-US' });
    expect(screen.getByRole('button', { name: /Trip/ }).textContent).toMatch(/Mar 5.*Mar 12, 2026/);
  });
});

describe('TimePicker', () => {
  test('reads a typed time in the shapes people type', async () => {
    const { component } = render(TimePicker, { label: 'At', locale: 'en-GB' });
    const change = vi.fn();
    component.$on('change', change);
    const field = screen.getByRole('combobox', { name: 'At' });
    for (const [typed, expected] of [
      ['930', '09:30'],
      ['9:30 pm', '21:30'],
      ['21.05', '21:05'],
      ['12am', '00:00'],
    ]) {
      await fireEvent.focus(field);
      await fireEvent.input(field, { target: { value: typed } });
      await fireEvent.blur(field);
      expect(change.mock.calls.at(-1)[0].detail).toBe(expected);
    }
  });

  test('picks from the list with the arrows and Enter', async () => {
    render(TimePicker, { label: 'At', value: '10:00', step: 30, locale: 'en-GB' });
    const field = screen.getByRole('combobox', { name: 'At' });
    await fireEvent.focus(field);
    await fireEvent.keyDown(field, { key: 'ArrowDown' });
    await tick();
    await fireEvent.keyDown(field, { key: 'ArrowDown' });
    await fireEvent.keyDown(field, { key: 'Enter' });
    expect(field.value).toBe('10:30');
  });
});

describe('CopyButton and CodeBlock', () => {
  test('copies and confirms in words', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(CopyButton, { text: 'npm test', label: 'Copy', copiedLabel: 'Copied' });
    await fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await tick();
    expect(writeText).toHaveBeenCalledWith('npm test');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Copied');
  });

  test('numbers and highlights lines, escaping plain code', () => {
    render(CodeBlock, { code: 'a\n<b>\nc', filename: 'x.js', lineNumbers: true, highlight: ['2-3'] });
    expect(screen.getByText('x.js')).toBeTruthy();
    const rows = document.querySelectorAll('code > span');
    expect(rows).toHaveLength(3);
    expect(rows[1].textContent).toContain('<b>');
    expect(rows[1].className).toContain('--ui-accent');
    expect(rows[0].className).not.toContain('--ui-accent');
  });
});

describe('accessibility regressions found by axe', () => {
  test('FileUpload keeps its native input outside the drop zone button', () => {
    render(FileUpload, { label: 'Drop files' });
    const zone = screen.getByRole('button', { name: /Drop files/ });
    expect(zone.querySelector('input')).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeTruthy();
  });

  test('TagInput does not claim combobox state on a plain textbox', () => {
    render(TagInput, { label: 'Tags', suggestions: ['work'] });
    const input = screen.getByRole('textbox', { name: 'Tags' });
    expect(input.hasAttribute('aria-expanded')).toBe(false);
    expect(input.hasAttribute('aria-autocomplete')).toBe(false);
  });

  test('a focusable tab panel shows the focus ring', () => {
    render(TabsPanelHarness);
    expect(screen.getByRole('tabpanel').className).toContain('focus-visible:outline-2');
  });
});

test('Tabs move the current style with the selection', async () => {
  render(TabsPanelHarness);
  const [a, b] = screen.getAllByRole('tab');
  expect(a.className).toContain('font-bold');
  await fireEvent.click(b);
  expect(b.className).toContain('font-bold');
  expect(a.className).not.toContain('font-bold');
});

test('the keyboard highlight in a Combobox moves on screen, not only in ARIA', async () => {
  render(Combobox, {
    label: 'Folder',
    options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ],
  });
  const input = screen.getByRole('combobox', { name: 'Folder' });
  await fireEvent.focus(input);
  await fireEvent.keyDown(input, { key: 'ArrowDown' });
  await fireEvent.keyDown(input, { key: 'ArrowDown' });
  const active = document.getElementById(input.getAttribute('aria-activedescendant'));
  expect(active.className).toContain('bg-surface text-ink');
  const others = screen.getAllByRole('option').filter((option) => option !== active);
  for (const option of others) expect(option.className).not.toContain('bg-surface text-ink');
});

describe('review fixes', () => {
  test('Calendar keeps one tab stop in the month on screen after Next month', async () => {
    render(Calendar, { value: '2026-03-31', locale: 'en-US' });
    await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    const stops = [...document.querySelectorAll('[data-date]')].filter((day) => day.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].dataset.date).toBe('2026-04-30');
  });

  test('Calendar arrows pass a disabled day instead of sticking before it', async () => {
    render(Calendar, { value: '2026-03-13', locale: 'en-US', isDisabled: (iso) => iso === '2026-03-14' });
    const friday = document.querySelector('[data-date="2026-03-13"]');
    friday.focus();
    await fireEvent.keyDown(friday, { key: 'ArrowRight' });
    await tick();
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    await tick();
    expect(document.activeElement.dataset.date).toBe('2026-03-15');
  });

  test('PinInput lets Tab move forward through an incomplete code', async () => {
    render(PinInput, { label: 'Code', length: 4 });
    const boxes = screen.getAllByRole('textbox');
    boxes[2].focus();
    expect(document.activeElement).toBe(boxes[2]);
  });

  test('PinInput keeps every digit of a code autofilled into a filled box', async () => {
    render(PinInput, { label: 'Code', length: 4, value: '9' });
    const first = screen.getAllByRole('textbox')[0];
    await fireEvent.input(first, { target: { value: '1234' } });
    expect(
      screen
        .getAllByRole('textbox')
        .map((box) => box.value)
        .join(''),
    ).toBe('1234');
  });
});

describe('NumberField review fixes', () => {
  async function typeInto(props, typed) {
    render(NumberField, { label: 'N', ...props });
    const field = screen.getByRole('spinbutton', { name: 'N' });
    await fireEvent.focus(field);
    await fireEvent.input(field, { target: { value: typed } });
    await fireEvent.blur(field);
    return Number(field.getAttribute('aria-valuenow'));
  }

  test('reads grouping and decimal marks the way they were meant', async () => {
    expect(await typeInto({ locale: 'en-US', step: 0.1 }, '1,234')).toBe(1234);
    cleanup();
    expect(await typeInto({ locale: 'en-US', step: 0.1 }, '1,234.5')).toBe(1234.5);
    cleanup();
    expect(await typeInto({ locale: 'de-DE', step: 0.1 }, '1.234,5')).toBe(1234.5);
    cleanup();
    expect(await typeInto({ locale: 'en-US', step: 0.1 }, '0,5')).toBe(0.5);
  });

  test('a finer min than the step keeps its precision', async () => {
    expect(await typeInto({ min: 0.25, step: 0.5 }, '1.2')).toBe(1.25);
    cleanup();
    expect(await typeInto({ step: 1e-7 }, '0.0000003')).toBeCloseTo(0.0000003, 10);
  });

  test('an arrow starts from what was typed, not the old value', async () => {
    render(NumberField, { label: 'N', value: 10 });
    const field = screen.getByRole('spinbutton', { name: 'N' });
    await fireEvent.focus(field);
    await fireEvent.input(field, { target: { value: '50' } });
    await fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.getAttribute('aria-valuenow')).toBe('51');
  });

  test('a click without a pointer press (a screen reader) steps once', async () => {
    render(NumberField, { label: 'N', value: 1 });
    await fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    expect(screen.getByRole('spinbutton', { name: 'N' }).getAttribute('aria-valuenow')).toBe('2');
  });
});

describe('TimePicker review fixes', () => {
  test('focusing and leaving the field keeps the time in a locale with its own day periods', async () => {
    for (const locale of ['ko-KR', 'zh-TW', 'en-US']) {
      const { component } = render(TimePicker, { label: 'At', value: '21:30', locale, hour12: true });
      const change = vi.fn();
      component.$on('change', change);
      const field = screen.getByRole('combobox', { name: 'At' });
      await fireEvent.focus(field);
      await fireEvent.blur(field);
      expect(change).not.toHaveBeenCalled();
      cleanup();
    }
  });

  test('a host id that is not a CSS selector does not break the list', async () => {
    render(TimePicker, { label: 'At', id: '2fa', value: '10:00' });
    const field = screen.getByRole('combobox', { name: 'At' });
    await fireEvent.focus(field);
    await fireEvent.keyDown(field, { key: 'ArrowDown' });
    await tick();
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  test('Escape closes the list without closing what it sits in', async () => {
    const outer = vi.fn();
    window.addEventListener('keydown', outer);
    render(TimePicker, { label: 'At', value: '10:00' });
    const field = screen.getByRole('combobox', { name: 'At' });
    await fireEvent.focus(field);
    await fireEvent.keyDown(field, { key: 'ArrowDown' });
    await fireEvent.keyDown(field, { key: 'Escape' });
    expect(outer.mock.calls.filter(([event]) => event.key === 'Escape')).toHaveLength(0);
    window.removeEventListener('keydown', outer);
  });
});

test('Toolbar steps over a disabled control and never leaves its tab stop on one', async () => {
  render(ToolbarDisabledHarness);
  await tick();
  const [cut, copy, paste] = ['Cut', 'Copy', 'Paste'].map((name) => screen.getByRole('button', { name }));
  expect(cut.getAttribute('tabindex')).toBe('0');
  cut.focus();
  await fireEvent.keyDown(cut, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(paste);
  expect(copy.getAttribute('tabindex')).toBe('-1');
});

test('a shortcut with Option or Shift matches by physical key', () => {
  const match = parseShortcut('shift+alt+p');
  expect(match({ key: 'Π', code: 'KeyP', shiftKey: true, altKey: true, metaKey: false, ctrlKey: false })).toBe(true);
  expect(match({ key: 'π', code: 'KeyO', shiftKey: true, altKey: true, metaKey: false, ctrlKey: false })).toBe(false);
});

test('ContextMenu groups rows under a heading, keeps disabled rows reachable and names its submenu', async () => {
  render(ContextMenuGroupsHarness);
  await fireEvent.contextMenu(screen.getByTestId('area'), { clientX: 10, clientY: 10 });
  const group = await screen.findByRole('group', { name: 'Colour' });
  expect(group.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
  const rows = screen.getAllByRole('menuitem');
  // The menu focuses its first row once it is visible; the key comes after that.
  await vi.waitFor(() => expect(document.activeElement).toBe(rows[0]));
  await fireEvent.keyDown(rows[0], { key: 'ArrowDown' });
  expect(document.activeElement.textContent).toContain('Share');
  const move = screen.getByRole('menuitem', { name: 'Move to' });
  move.focus();
  await fireEvent.keyDown(move, { key: 'ArrowRight' });
  await tick();
  await tick();
  const submenu = screen.getByRole('menu', { name: 'Move to' });
  expect(move.getAttribute('aria-controls')).toBe(submenu.id);
});

test('one overlay closing does not free the page while another is open', async () => {
  const { component } = render(OverlayStackHarness);
  component.$set({ drawer: true });
  await tick();
  component.$set({ modal: true });
  await tick();
  expect(document.body.style.overflow).toBe('hidden');
  // The drawer underneath closes first: each overlay used to restore the page on
  // its own, and this order handed scrolling back while the modal was still open.
  // Each overlay holds the page until its exit has finished, so the checks wait for it to leave.
  component.$set({ drawer: false });
  await vi.waitFor(() => expect(document.querySelectorAll('[aria-modal="true"]')).toHaveLength(1));
  expect(document.body.style.overflow).toBe('hidden');
  component.$set({ modal: false });
  await vi.waitFor(() => expect(document.body.style.overflow).toBe(''));
});

describe('third review pass', () => {
  test('DatePicker can leave the chosen month and keeps focus across the year', async () => {
    const { container } = render(DatePicker, { label: 'Due', value: '2024-11-15', locale: 'en-US' });
    await fireEvent.click(screen.getByRole('button', { name: /Due/ }));
    await tick();
    await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    await tick();
    expect(container.querySelector('[data-date="2025-01-15"]')).toBeTruthy();
  });

  test('NumberField keeps a German value through focus and blur', async () => {
    const { component } = render(NumberField, { label: 'N', value: 1.234, step: 0.001, locale: 'de-DE' });
    const change = vi.fn();
    component.$on('change', change);
    const field = screen.getByRole('spinbutton', { name: 'N' });
    await fireEvent.focus(field);
    expect(field.value).toBe('1,234');
    await fireEvent.blur(field);
    expect(change).not.toHaveBeenCalled();
    expect(field.getAttribute('aria-valuenow')).toBe('1.234');
  });

  test('TimePicker keeps a morning time in a locale whose morning word holds a p', async () => {
    for (const locale of ['ms', 'sq']) {
      const { component } = render(TimePicker, { label: 'At', value: '09:30', locale });
      const change = vi.fn();
      component.$on('change', change);
      const field = screen.getByRole('combobox', { name: 'At' });
      await fireEvent.focus(field);
      await fireEvent.blur(field);
      expect(change).not.toHaveBeenCalled();
      cleanup();
    }
  });

  test('one Escape closes only the topmost overlay', async () => {
    const { component } = render(OverlayStackHarness);
    component.$set({ drawer: true });
    await tick();
    component.$set({ modal: true });
    await tick();
    await fireEvent.keyDown(window, { key: 'Escape' });
    await tick();
    expect(screen.queryByRole('dialog', { name: 'Modal' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Drawer' })).toBeTruthy();
  });

  test('TagInput commits on blur without pulling focus back', async () => {
    render(TagFocusHarness);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    input.focus();
    await fireEvent.input(input, { target: { value: 'alpha' } });
    const next = screen.getByRole('button', { name: 'Next' });
    next.focus();
    await fireEvent.focusOut(input, { relatedTarget: next });
    await tick();
    await tick();
    expect(document.activeElement).toBe(next);
  });

  test('a calendar shown at a host month still has one tab stop', () => {
    render(Calendar, { month: '2025-03', locale: 'en-US' });
    const stops = [...document.querySelectorAll('[data-date]')].filter((day) => day.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].dataset.date.startsWith('2025-03')).toBe(true);
  });

  test('a range announces the real selection, not the preview', async () => {
    render(Calendar, { mode: 'range', month: '2026-03', locale: 'en-US' });
    const day = (n) => document.querySelector(`[data-date="2026-03-${String(n).padStart(2, '0')}"]`);
    await fireEvent.click(day(10));
    await fireEvent.keyDown(day(10), { key: 'ArrowRight' });
    await tick();
    expect(day(11).getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(day(12));
    expect(day(11).getAttribute('aria-pressed')).toBe('true');
    expect(day(10).getAttribute('aria-label')).toMatch(/start of range/);
  });
});

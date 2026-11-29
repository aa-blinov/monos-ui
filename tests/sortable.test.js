import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import SortableList from '../src/components/SortableList.svelte';
import KanbanBoard from '../src/components/KanbanBoard.svelte';
import { moveItem, slotIndex } from '../src/sortable.js';

// jsdom has no PointerEvent, and without one the pointer fields of a fired event are lost.
if (typeof window.PointerEvent === 'undefined') {
  window.PointerEvent = class PointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.pointerType = init.pointerType ?? 'mouse';
    }
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// LiveRegion empties itself and refills after a short gap so a reader hears a repeat.
const spoken = async () => {
  await new Promise((resolve) => setTimeout(resolve, 80));
  return screen.getByRole('status').textContent.trim();
};

const notes = () => [
  { id: 'a', label: 'Roadmap' },
  { id: 'b', label: 'Groceries' },
  { id: 'c', label: 'Reading list' },
];

const order = () => screen.getAllByRole('listitem').map((row) => row.textContent.trim());
const grip = (name) => screen.getByRole('button', { name: `Drag to reorder, ${name}` });

describe('sortable helpers', () => {
  test('moveItem copies the list with one entry moved', () => {
    const list = ['a', 'b', 'c'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(list).toEqual(['a', 'b', 'c']);
  });

  test('slotIndex counts the rows whose middle the point has passed, skipping the dragged one', () => {
    const rows = [0, 40, 80].map((top) => {
      const element = document.createElement('div');
      element.getBoundingClientRect = () => ({ left: 0, top, width: 100, height: 40, right: 100, bottom: top + 40 });
      return element;
    });
    expect(slotIndex(rows, 0, { x: 10, y: 70 })).toBe(1);
    expect(slotIndex(rows, 0, { x: 10, y: 110 })).toBe(2);
    expect(slotIndex(rows, -1, { x: 10, y: 5 })).toBe(0);
  });
});

describe('SortableList', () => {
  test('renders a named list of rows with one roving grip', () => {
    render(SortableList, { items: notes(), label: 'Notes' });
    expect(screen.getByRole('list', { name: 'Notes' })).toBeTruthy();
    expect(order()).toEqual(['Roadmap', 'Groceries', 'Reading list']);
    expect(grip('Roadmap').tabIndex).toBe(0);
    expect(grip('Groceries').tabIndex).toBe(-1);
  });

  test('arrows walk between grips while nothing is carried', async () => {
    render(SortableList, { items: notes(), label: 'Notes' });
    grip('Roadmap').focus();
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowDown' });
    await tick();
    expect(document.activeElement).toBe(grip('Groceries'));
    expect(grip('Groceries').tabIndex).toBe(0);
    await fireEvent.keyDown(grip('Groceries'), { key: 'End' });
    await tick();
    expect(document.activeElement).toBe(grip('Reading list'));
  });

  test('Space picks up, arrows move, Space drops, and change reports the move', async () => {
    const { component } = render(SortableList, { items: notes(), label: 'Notes' });
    const change = vi.fn();
    component.$on('change', change);
    grip('Roadmap').focus();
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    expect(await spoken()).toBe(
      'Roadmap, picked up. Position 1 of 3. Use the arrow keys to move, Space to drop, Escape to cancel.',
    );
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowDown' });
    await tick();
    expect(order()).toEqual(['Groceries', 'Roadmap', 'Reading list']);
    expect(document.activeElement).toBe(grip('Roadmap'));
    expect(await spoken()).toBe('Roadmap, moved to position 2 of 3.');
    // The bound list waits for the drop.
    expect(change).not.toHaveBeenCalled();
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowDown' });
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    await tick();
    expect(order()).toEqual(['Groceries', 'Reading list', 'Roadmap']);
    expect(await spoken()).toBe('Roadmap, dropped. Position 3 of 3.');
    expect(change).toHaveBeenCalledTimes(1);
    const detail = change.mock.calls[0][0].detail;
    expect(detail.from).toBe(0);
    expect(detail.to).toBe(2);
    expect(detail.items.map((item) => item.id)).toEqual(['b', 'c', 'a']);
  });

  test('Escape puts the row back and says so', async () => {
    const { component } = render(SortableList, { items: notes(), label: 'Notes' });
    const change = vi.fn();
    component.$on('change', change);
    grip('Groceries').focus();
    await fireEvent.keyDown(grip('Groceries'), { key: 'Enter' });
    await fireEvent.keyDown(grip('Groceries'), { key: 'ArrowUp' });
    await tick();
    expect(order()).toEqual(['Groceries', 'Roadmap', 'Reading list']);
    await fireEvent.keyDown(grip('Groceries'), { key: 'Escape' });
    await tick();
    expect(order()).toEqual(['Roadmap', 'Groceries', 'Reading list']);
    expect(await spoken()).toBe('Reorder cancelled. Groceries returned to position 2.');
    expect(change).not.toHaveBeenCalled();
  });

  test('a drop in the same place reports nothing', async () => {
    const { component } = render(SortableList, { items: notes(), label: 'Notes' });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowUp' });
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    expect(change).not.toHaveBeenCalled();
  });

  test('announcements and the grip name are props', async () => {
    render(SortableList, {
      items: notes(),
      label: 'Notizen',
      grabLabel: 'Ziehen',
      announceGrab: (item, position, total) => `${item.label} ${position}/${total}`,
    });
    const button = screen.getByRole('button', { name: 'Ziehen, Roadmap' });
    await fireEvent.keyDown(button, { key: ' ' });
    expect(await spoken()).toBe('Roadmap 1/3');
  });

  test('a horizontal list moves with Left and Right', async () => {
    render(SortableList, { items: notes(), label: 'Notes', orientation: 'horizontal' });
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowDown' });
    await tick();
    expect(order()[0]).toBe('Roadmap');
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowRight' });
    await tick();
    expect(order()).toEqual(['Groceries', 'Roadmap', 'Reading list']);
  });

  test('without a handle the row is the button', async () => {
    render(SortableList, { items: notes(), label: 'Notes', handle: false });
    const row = grip('Roadmap');
    expect(row.tagName).toBe('DIV');
    await fireEvent.keyDown(row, { key: ' ' });
    await fireEvent.keyDown(row, { key: 'ArrowDown' });
    await tick();
    expect(order()[1]).toBe('Roadmap');
  });

  test('disabled lists do not pick anything up', async () => {
    render(SortableList, { items: notes(), label: 'Notes', disabled: true });
    expect(grip('Roadmap').disabled).toBe(true);
    await fireEvent.keyDown(grip('Roadmap'), { key: ' ' });
    await fireEvent.keyDown(grip('Roadmap'), { key: 'ArrowDown' });
    expect(order()[0]).toBe('Roadmap');
  });

  test('a pointer drag runs without layout and Escape restores the order', async () => {
    const { component } = render(SortableList, { items: notes(), label: 'Notes' });
    const change = vi.fn();
    component.$on('change', change);
    const button = grip('Roadmap');
    await fireEvent.pointerDown(button, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 10 });
    await fireEvent.pointerMove(window, { pointerId: 1, clientX: 10, clientY: 60 });
    await tick();
    // The lifted copy is hidden from assistive technology.
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(1);
    await fireEvent.keyDown(window, { key: 'Escape' });
    await tick();
    expect(order()).toEqual(['Roadmap', 'Groceries', 'Reading list']);
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(0);
    expect(change).not.toHaveBeenCalled();
  });

  test('a pointer release ends the drag and a small wobble is a click', async () => {
    render(SortableList, { items: notes(), label: 'Notes' });
    const button = grip('Groceries');
    await fireEvent.pointerDown(button, { pointerId: 2, pointerType: 'mouse', button: 0, clientX: 10, clientY: 10 });
    await fireEvent.pointerMove(window, { pointerId: 2, clientX: 11, clientY: 11 });
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(0);
    await fireEvent.pointerMove(window, { pointerId: 2, clientX: 10, clientY: 90 });
    await fireEvent.pointerUp(window, { pointerId: 2, clientX: 10, clientY: 90 });
    await tick();
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(0);
    expect(order()).toHaveLength(3);
  });

  test('a finger on a whole row waits for a long press before it lifts', async () => {
    vi.useFakeTimers();
    render(SortableList, { items: notes(), label: 'Notes', handle: false });
    const row = grip('Roadmap');
    await fireEvent.pointerDown(row, { pointerId: 3, pointerType: 'touch', clientX: 10, clientY: 10 });
    // Travel before the press counts as a scroll.
    await fireEvent.pointerMove(window, { pointerId: 3, clientX: 10, clientY: 40 });
    vi.advanceTimersByTime(400);
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(0);
    await fireEvent.pointerUp(window, { pointerId: 3 });
    await fireEvent.pointerDown(row, { pointerId: 4, pointerType: 'touch', clientX: 10, clientY: 10 });
    vi.advanceTimersByTime(400);
    await tick();
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(1);
    await fireEvent.pointerCancel(window, { pointerId: 4 });
    await tick();
    expect(document.querySelectorAll('[aria-hidden="true"][data-sortable-row]').length).toBe(0);
  });
});

describe('KanbanBoard', () => {
  const board = () => [
    {
      id: 'inbox',
      title: 'Inbox',
      items: [
        { id: 'a', title: 'Roadmap' },
        { id: 'b', title: 'Groceries' },
      ],
    },
    { id: 'doing', title: 'In progress', items: [{ id: 'c', title: 'Reading list' }] },
    { id: 'done', title: 'Done', items: [] },
  ];

  const card = (name) => screen.getByRole('button', { name: `Drag to move, ${name}` });
  const column = (name) =>
    Array.from(
      screen.getByRole('list', { name: new RegExp(`^${name}`) }).querySelectorAll('[data-kanban-control]'),
      (element) => element.textContent.trim(),
    );

  test('each column is a labelled region holding a list', () => {
    render(KanbanBoard, { columns: board(), label: 'Notes board' });
    expect(screen.getByRole('group', { name: 'Notes board' })).toBeTruthy();
    expect(screen.getAllByRole('region')).toHaveLength(3);
    expect(column('Inbox')).toEqual(['Roadmap', 'Groceries']);
    expect(card('Roadmap').tabIndex).toBe(0);
    expect(card('Reading list').tabIndex).toBe(-1);
  });

  test('arrows walk between cards and across columns', async () => {
    render(KanbanBoard, { columns: board(), label: 'Notes board' });
    card('Roadmap').focus();
    await fireEvent.keyDown(card('Roadmap'), { key: 'ArrowDown' });
    await tick();
    expect(document.activeElement).toBe(card('Groceries'));
    await fireEvent.keyDown(card('Groceries'), { key: 'ArrowRight' });
    await tick();
    expect(document.activeElement).toBe(card('Reading list'));
  });

  test('a card picked up moves within its column and across columns by keyboard', async () => {
    const { component } = render(KanbanBoard, { columns: board(), label: 'Notes board' });
    const change = vi.fn();
    component.$on('change', change);
    card('Roadmap').focus();
    await fireEvent.keyDown(card('Roadmap'), { key: ' ' });
    expect(await spoken()).toBe(
      'Roadmap, picked up in Inbox. Position 1 of 2. Use the arrow keys to move, Space to drop, Escape to cancel.',
    );
    await fireEvent.keyDown(card('Roadmap'), { key: 'ArrowDown' });
    await tick();
    expect(column('Inbox')).toEqual(['Groceries', 'Roadmap']);
    expect(await spoken()).toBe('Roadmap, moved to Inbox, position 2 of 2.');
    await fireEvent.keyDown(card('Roadmap'), { key: 'ArrowRight' });
    await tick();
    expect(column('In progress')).toEqual(['Reading list', 'Roadmap']);
    expect(await spoken()).toBe('Roadmap, moved to In progress, position 2 of 2.');
    // The card is redrawn in its new column and keeps the focus.
    expect(document.activeElement).toBe(card('Roadmap'));
    await fireEvent.keyDown(card('Roadmap'), { key: 'ArrowRight' });
    await tick();
    expect(column('Done')).toEqual(['Roadmap']);
    await fireEvent.keyDown(card('Roadmap'), { key: 'Enter' });
    await tick();
    expect(await spoken()).toBe('Roadmap, dropped in Done, position 1 of 1.');
    const detail = change.mock.calls[0][0].detail;
    expect(detail.item.id).toBe('a');
    expect(detail.from).toEqual({ column: 'inbox', index: 0 });
    expect(detail.to).toEqual({ column: 'done', index: 0 });
    expect(detail.columns[0].items.map((item) => item.id)).toEqual(['b']);
    expect(detail.columns[2].items.map((item) => item.id)).toEqual(['a']);
  });

  test('a card carried to another column is scrolled into view', async () => {
    // The keyed card keeps its element and its focus, so nothing else would
    // bring it into a narrow board's view.
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = scrolled;
    try {
      render(KanbanBoard, { columns: board(), label: 'Notes board' });
      card('Roadmap').focus();
      await fireEvent.keyDown(card('Roadmap'), { key: ' ' });
      await fireEvent.keyDown(card('Roadmap'), { key: 'ArrowRight' });
      await tick();
      await tick();
      expect(scrolled).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      expect(scrolled.mock.contexts.at(-1)).toBe(card('Roadmap'));
    } finally {
      delete Element.prototype.scrollIntoView;
    }
  });

  test('Escape returns a card to its own column', async () => {
    const { component } = render(KanbanBoard, { columns: board(), label: 'Notes board' });
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.keyDown(card('Groceries'), { key: ' ' });
    await fireEvent.keyDown(card('Groceries'), { key: 'ArrowRight' });
    await tick();
    expect(column('In progress')).toContain('Groceries');
    await fireEvent.keyDown(card('Groceries'), { key: 'Escape' });
    await tick();
    expect(column('Inbox')).toEqual(['Roadmap', 'Groceries']);
    expect(column('In progress')).toEqual(['Reading list']);
    expect(await spoken()).toBe('Move cancelled. Groceries returned to Inbox, position 2.');
    expect(change).not.toHaveBeenCalled();
  });

  test('a pointer drag runs without layout and a release ends it', async () => {
    render(KanbanBoard, { columns: board(), label: 'Notes board' });
    const target = card('Roadmap');
    await fireEvent.pointerDown(target, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 10 });
    await fireEvent.pointerMove(window, { pointerId: 1, clientX: 300, clientY: 20 });
    await tick();
    expect(document.querySelectorAll('[aria-hidden="true"][data-kanban-card]').length).toBe(1);
    await fireEvent.pointerUp(window, { pointerId: 1, clientX: 300, clientY: 20 });
    await tick();
    expect(document.querySelectorAll('[aria-hidden="true"][data-kanban-card]').length).toBe(0);
    const total = ['Inbox', 'In progress', 'Done'].reduce((sum, name) => sum + column(name).length, 0);
    expect(total).toBe(3);
  });
});

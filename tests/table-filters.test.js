import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import Table from '../src/components/Table.svelte';

afterEach(() => cleanup());

const columns = [
  { key: 'name', label: 'Name', sortable: true, filter: 'text' },
  {
    key: 'kind',
    label: 'Kind',
    filter: 'select',
    filterOptions: [
      { value: 'view', label: 'View' },
      { value: 'folder', label: 'Folder' },
    ],
  },
  { key: 'size', label: 'Size', sortable: true },
];

const rows = [
  { id: 'board', name: 'Board', kind: 'view', size: 12 },
  { id: 'today', name: 'Today', kind: 'view', size: 4 },
  { id: 'archive', name: 'Archive', kind: 'folder', size: 128 },
  { id: 'inbox', name: 'Inbox', kind: 'folder', size: 9 },
];

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .filter((row) => !row.querySelector('[aria-expanded]'))
    .map((row) => row.querySelectorAll('td')[0]?.textContent.trim())
    .filter(Boolean);

describe('Table filters', () => {
  test('a text filter narrows the rows as it is typed, and its button says the value', async () => {
    const { component } = render(Table, { columns, rows });
    const filter = vi.fn();
    component.$on('filter', filter);
    const button = screen.getByRole('button', { name: 'Filter Name' });
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    await fireEvent.click(button);
    await tick();
    const dialog = screen.getByRole('dialog', { name: 'Filter by Name' });
    const field = within(dialog).getByRole('searchbox', { name: 'Filter by Name' });
    expect(document.activeElement).toBe(field);
    await fireEvent.input(field, { target: { value: 'boa' } });
    await tick();
    expect(names()).toEqual(['Board']);
    expect(filter.mock.calls.at(-1)[0].detail).toEqual({ name: 'boa' });
    expect(screen.getByRole('button', { name: 'Filter Name: boa' })).toBe(button);
  });

  test('an active filter shows as a chip, the count is announced, and Clear filters drops them', async () => {
    const { container } = render(Table, { columns, rows, filters: { kind: 'folder' } });
    expect(names()).toEqual(['Archive', 'Inbox']);
    // The chip and the button use the option's label, not its value.
    expect(screen.getByText('Kind: Folder')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Filter Kind: Folder' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove filter Kind: Folder' }));
    await tick();
    expect(names()).toHaveLength(4);
    expect(container.querySelector('[aria-live="polite"]').textContent).toBe('4 rows');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  test('a select filter matches exactly and works with sort', async () => {
    render(Table, { columns, rows, sort: { key: 'size', direction: 'asc' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Filter Kind' }));
    await tick();
    const select = screen.getByRole('combobox', { name: 'Filter by Kind' });
    expect([...select.options].map((option) => option.textContent)).toEqual(['Any', 'View', 'Folder']);
    select.value = 'folder';
    await fireEvent.change(select);
    await tick();
    expect(names()).toEqual(['Inbox', 'Archive']);
    await fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await tick();
    expect(names()).toEqual(['Today', 'Inbox', 'Board', 'Archive']);
  });

  test('no match shows the empty words', () => {
    render(Table, { columns, rows, filters: { name: 'zzz' }, emptyLabel: 'Nothing here' });
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });

  test('manualFilter leaves the rows to the host', () => {
    render(Table, { columns, rows, filters: { name: 'zzz' }, manualFilter: true });
    expect(names()).toHaveLength(4);
  });

  test('Escape closes the panel and gives focus back to its button', async () => {
    render(Table, { columns, rows });
    const button = screen.getByRole('button', { name: 'Filter Name' });
    await fireEvent.click(button);
    await tick();
    expect(screen.getByRole('dialog', { name: 'Filter by Name' })).toBeTruthy();
    await fireEvent.keyDown(window, { key: 'Escape' });
    await tick();
    expect(screen.queryByRole('dialog', { name: 'Filter by Name' })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe('Table grouping', () => {
  const plain = columns.map((column) => ({ key: column.key, label: column.label, sortable: column.sortable }));
  const groupRows = () =>
    screen.getAllByRole('button').filter((button) => button.hasAttribute('aria-expanded') && !button.closest('th'));

  test('rows sit under a header per group, sorted inside it', async () => {
    render(Table, { columns: plain, rows, groupBy: 'kind', sort: { key: 'name', direction: 'asc' } });
    const headers = groupRows();
    expect(headers.map((button) => button.textContent.replace(/\s+/g, ' ').trim())).toEqual([
      'folder 2 , 2 rows',
      'view 2 , 2 rows',
    ]);
    expect(headers[0].getAttribute('aria-expanded')).toBe('true');
    expect(names()).toEqual(['Archive', 'Inbox', 'Board', 'Today']);
  });

  test('a header collapses and expands its group', async () => {
    const { component } = render(Table, {
      columns: plain,
      rows,
      groupBy: (row) => (row.size > 10 ? 'Large' : 'Small'),
    });
    const group = vi.fn();
    component.$on('group', group);
    const [large] = groupRows();
    await fireEvent.click(large);
    await tick();
    expect(large.getAttribute('aria-expanded')).toBe('false');
    expect(group.mock.calls[0][0].detail).toEqual(['Large']);
    expect(names()).toEqual(['Today', 'Inbox']);
    await fireEvent.click(large);
    await tick();
    expect(names()).toHaveLength(4);
  });

  test('a group checkbox selects its rows and shows a mixed state', async () => {
    const { component } = render(Table, {
      columns: plain,
      rows,
      groupBy: 'kind',
      groupLabel: (key) => (key === 'view' ? 'Views' : 'Folders'),
      selectable: true,
    });
    const select = vi.fn();
    component.$on('select', select);
    const views = screen.getByRole('checkbox', { name: 'Select Views' });
    await fireEvent.click(views);
    await tick();
    expect(select.mock.calls.at(-1)[0].detail).toEqual(['board', 'today']);
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    await tick();
    expect(screen.getByRole('checkbox', { name: 'Select Views' }).indeterminate).toBe(true);
  });

  test('with virtual, headers count as rows and the row numbers stay honest', () => {
    render(Table, { columns: plain, rows, groupBy: 'kind', virtual: true, rowHeight: 40, height: 400 });
    const table = screen.getByRole('table');
    expect(table.getAttribute('aria-rowcount')).toBe('7');
    const indices = screen
      .getAllByRole('row')
      .map((row) => row.getAttribute('aria-rowindex'))
      .filter(Boolean);
    expect(indices).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
});

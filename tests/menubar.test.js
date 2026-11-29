import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { tick } from 'svelte';
import Menubar from '../src/components/Menubar.svelte';
import ShortcutsDialog from '../src/components/ShortcutsDialog.svelte';
import { createShortcuts, shortcuts } from '../src/shortcuts.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const key = (init) => new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });

describe('createShortcuts', () => {
  test('registers, runs the first match and publishes the list', () => {
    const registry = createShortcuts();
    const run = vi.fn();
    registry.register({ id: 'new', keys: 'ctrl+n', label: 'New note', group: 'File', run });
    expect(get(registry.list)).toEqual([
      expect.objectContaining({ id: 'new', keys: 'ctrl+n', label: 'New note', group: 'File' }),
    ]);
    const event = key({ key: 'n', ctrlKey: true });
    expect(registry.handle(event)).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(registry.handle(key({ key: 'n' }))).toBe(false);
  });

  test('warns when two shortcuts share keys in one scope, not across scopes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const registry = createShortcuts();
    registry.register({ id: 'a', keys: 'ctrl+k', run() {} });
    registry.register({ id: 'b', keys: 'ctrl+j', scope: 'editor', run() {} });
    registry.register({ id: 'c', keys: 'ctrl+j', run() {} });
    expect(warn).not.toHaveBeenCalled();
    registry.register({ id: 'd', keys: ['shift+?', 'Ctrl+K'], run() {} });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"a"');
  });

  test('ignores text fields unless the shortcut opts in', () => {
    const registry = createShortcuts();
    const plain = vi.fn();
    const everywhere = vi.fn();
    registry.register({ id: 'help', keys: '?', run: plain });
    registry.register({ id: 'save', keys: 'ctrl+s', allowInFields: true, run: everywhere });
    const input = document.createElement('input');
    document.body.appendChild(input);
    const fromField = key({ key: '?', shiftKey: true });
    Object.defineProperty(fromField, 'target', { value: input });
    expect(registry.handle(fromField)).toBe(false);
    const saveInField = key({ key: 's', ctrlKey: true });
    Object.defineProperty(saveInField, 'target', { value: input });
    expect(registry.handle(saveInField)).toBe(true);
    expect(everywhere).toHaveBeenCalledTimes(1);
    // `?` is Shift+/ on most layouts; the character is the shortcut.
    expect(registry.handle(key({ key: '?', shiftKey: true }))).toBe(true);
    expect(plain).toHaveBeenCalledTimes(1);
  });

  test('skips a shortcut whose when() is false and falls through to the next', () => {
    const registry = createShortcuts();
    const first = vi.fn();
    const second = vi.fn();
    let editing = false;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    registry.register({ id: 'one', keys: 'ctrl+b', when: () => editing, run: first });
    registry.register({ id: 'two', keys: 'ctrl+b', run: second });
    registry.handle(key({ key: 'b', ctrlKey: true }));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    editing = true;
    registry.handle(key({ key: 'b', ctrlKey: true }));
    expect(first).toHaveBeenCalledTimes(1);
  });

  test('unregisters and listens through the action on a node only', () => {
    const registry = createShortcuts();
    const run = vi.fn();
    const off = registry.register({ id: 'zoom', keys: 'ctrl+=', run });
    const node = document.createElement('div');
    const outside = document.createElement('button');
    const inside = document.createElement('button');
    node.appendChild(inside);
    document.body.append(node, outside);
    const action = shortcuts(node, registry);
    inside.dispatchEvent(key({ key: '=', ctrlKey: true }));
    outside.dispatchEvent(key({ key: '=', ctrlKey: true }));
    expect(run).toHaveBeenCalledTimes(1);
    off();
    expect(get(registry.list)).toEqual([]);
    inside.dispatchEvent(key({ key: '=', ctrlKey: true }));
    expect(run).toHaveBeenCalledTimes(1);
    action.destroy();
  });

  test('listens on the window when asked', () => {
    const registry = createShortcuts();
    const run = vi.fn();
    registry.register({ id: 'find', keys: 'ctrl+f', run });
    const node = document.createElement('div');
    document.body.appendChild(node);
    const action = shortcuts(node, { registry, global: true });
    document.body.dispatchEvent(key({ key: 'f', ctrlKey: true }));
    expect(run).toHaveBeenCalledTimes(1);
    action.destroy();
    document.body.dispatchEvent(key({ key: 'f', ctrlKey: true }));
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('Menubar', () => {
  const menus = [
    {
      label: 'File',
      items: [
        { value: 'new', label: 'New note', shortcut: 'mod+n' },
        { value: 'recent', label: 'Open recent', items: [{ value: 'roadmap', label: 'Roadmap' }] },
        { value: 'close', label: 'Close' },
      ],
    },
    { label: 'Edit', items: [{ value: 'undo', label: 'Undo' }] },
    { label: 'View', items: [{ value: 'sidebar', label: 'Toggle sidebar', checked: true }] },
  ];

  const settle = async () => {
    await tick();
    await tick();
    await tick();
  };

  test('is one tab stop and walks its menus with the arrows', async () => {
    render(Menubar, { menus, label: 'Notes' });
    expect(screen.getByRole('menubar', { name: 'Notes' })).toBeTruthy();
    const [file, edit, view] = ['File', 'Edit', 'View'].map((name) => screen.getByRole('menuitem', { name }));
    expect([file.tabIndex, edit.tabIndex, view.tabIndex]).toEqual([0, -1, -1]);
    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(edit);
    expect(edit.tabIndex).toBe(0);
    await fireEvent.keyDown(edit, { key: 'ArrowLeft' });
    await fireEvent.keyDown(file, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(view);
  });

  test('opens with ArrowDown on the first item and ArrowUp on the last', async () => {
    render(Menubar, { menus });
    const file = screen.getByRole('menuitem', { name: 'File' });
    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowDown' });
    await settle();
    const menu = screen.getByRole('menu', { name: 'File' });
    expect(file.getAttribute('aria-expanded')).toBe('true');
    expect(file.getAttribute('aria-controls')).toBe(menu.id);
    expect(document.activeElement.textContent).toContain('New note');
    await fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await settle();
    expect(document.activeElement).toBe(file);
    expect(file.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.keyDown(file, { key: 'ArrowUp' });
    await settle();
    expect(document.activeElement.textContent).toContain('Close');
  });

  // tests/setup.js refuses focus inside a hidden box, as a browser does, so this
  // fails if the panel focuses its first item before it is shown.
  test('the first item takes focus only once the panel is visible', async () => {
    render(Menubar, { menus });
    const file = screen.getByRole('menuitem', { name: 'File' });
    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowDown' });
    await settle();
    await settle();
    expect(document.activeElement.textContent).toContain('New note');
  });

  test('carries the open menu to its neighbour with Left and Right', async () => {
    render(Menubar, { menus });
    const file = screen.getByRole('menuitem', { name: 'File' });
    file.focus();
    await fireEvent.keyDown(file, { key: 'Enter' });
    await settle();
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    await settle();
    expect(screen.getByRole('menuitem', { name: 'Edit' }).getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement.textContent).toContain('Undo');
    // Keys a frame apart, as a person presses them: each menu focuses its first
    // item once its panel is visible, before the next key reaches it.
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
    await settle();
    expect(document.activeElement.textContent).toContain('New note');
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
    await settle();
    expect(screen.getByRole('menuitem', { name: 'View' }).getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement.textContent).toContain('Toggle sidebar');
  });

  test('keeps ArrowRight for a submenu and dispatches the chosen item', async () => {
    const { component } = render(Menubar, { menus });
    const select = vi.fn();
    component.$on('select', select);
    const file = screen.getByRole('menuitem', { name: 'File' });
    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowDown' });
    await settle();
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' });
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    await settle();
    expect(screen.getByRole('menu', { name: 'Open recent' })).toBeTruthy();
    expect(file.getAttribute('aria-expanded')).toBe('true');
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Roadmap' }));
    await settle();
    expect(select.mock.calls[0][0].detail.value).toBe('roadmap');
    expect(document.activeElement).toBe(file);
  });

  test('moves by typeahead and reaches the bar from F10', async () => {
    render(Menubar, { menus });
    const file = screen.getByRole('menuitem', { name: 'File' });
    const view = screen.getByRole('menuitem', { name: 'View' });
    file.focus();
    await fireEvent.keyDown(file, { key: 'v' });
    expect(document.activeElement).toBe(view);
    view.blur();
    await fireEvent.keyDown(window, { key: 'F10' });
    expect(document.activeElement).toBe(view);
  });

  test('folds into one menu button that lists every menu under headings', async () => {
    render(Menubar, { menus, menuLabel: 'Menu' });
    await fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    await settle();
    const menu = screen.getByRole('menu', { name: 'Menu' });
    expect(menu.querySelectorAll('[role="group"]')).toHaveLength(3);
    expect(screen.getByRole('group', { name: 'Edit' }).textContent).toContain('Undo');
  });
});

describe('ShortcutsDialog', () => {
  const list = [
    { keys: 'mod+n', label: 'New note', group: 'File' },
    { keys: ['mod+shift+z', 'mod+y'], label: 'Redo', group: 'Edit' },
    { keys: 'mod+z', label: 'Undo', group: 'Edit' },
    { keys: '?', label: 'Show shortcuts' },
  ];

  test('groups shortcuts and filters them by label', async () => {
    render(ShortcutsDialog, { open: true, shortcuts: list, emptyLabel: 'Nothing here' });
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent.trim())).toEqual([
      'File',
      'Edit',
      'General',
    ]);
    const edit = screen.getByRole('region', { name: 'Edit' });
    expect(edit.querySelectorAll('li')).toHaveLength(2);
    expect(edit.textContent).toContain('or');
    const search = screen.getByRole('searchbox', { name: 'Search shortcuts' });
    await fireEvent.input(search, { target: { value: 'redo' } });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'File' })).toBeNull();
    await fireEvent.input(search, { target: { value: 'qqq' } });
    expect(screen.getByRole('status').textContent).toBe('Nothing here');
  });

  test('reads a registry and follows it', async () => {
    const registry = createShortcuts();
    registry.register({ id: 'new', keys: 'ctrl+n', label: 'New note', group: 'File', run() {} });
    render(ShortcutsDialog, { open: true, shortcuts: registry });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    registry.register({ id: 'find', keys: 'ctrl+f', label: 'Find', group: 'Edit', run() {} });
    await tick();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('opens from ? and not while typing', async () => {
    render(ShortcutsDialog, { shortcuts: list });
    expect(screen.queryByRole('dialog')).toBeNull();
    const input = document.createElement('input');
    document.body.appendChild(input);
    await fireEvent.keyDown(input, { key: '?', shiftKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    await fireEvent.keyDown(window, { key: '?', shiftKey: true });
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy();
  });
});

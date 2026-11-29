import { afterEach, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import LayersHarness from './fixtures/LayersHarness.svelte';
import Menu from '../src/components/Menu.svelte';
import Tooltip from '../src/components/Tooltip.svelte';

afterEach(() => cleanup());

// Layers inside layers: one key, one click or one Tab should reach the
// innermost layer only, as it does in a native dialog with a native select.

test('Escape in a Select closes the list and leaves the dialog around it open', async () => {
  render(LayersHarness, { scenario: 'select' });
  await tick();
  await fireEvent.click(screen.getByRole('button', { name: /Pick/ }));
  await tick();
  expect(screen.getByRole('listbox')).toBeTruthy();
  await fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  await tick();
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(screen.getByTestId('state').textContent).toBe('open');
});

test('Escape in a Menu closes the menu and leaves the dialog around it open', async () => {
  render(LayersHarness, { scenario: 'menu' });
  await tick();
  await fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
  await tick();
  await fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  await tick();
  expect(screen.queryByRole('menu')).toBeNull();
  expect(screen.getByTestId('state').textContent).toBe('open');
});

test('Tab from the last tabbable wraps, past a roving item at tabindex -1', async () => {
  // jsdom lays nothing out; every element counts as visible here.
  const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get() {
      return this.parentNode;
    },
  });
  try {
    render(LayersHarness, { scenario: 'trap' });
    await tick();
    const last = screen.getByRole('button', { name: 'Real last' });
    last.focus();
    const wrapped = !(await fireEvent.keyDown(last, { key: 'Tab' }));
    expect(wrapped).toBe(true);
  } finally {
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', descriptor);
  }
});

test('a Drawer unmounted while open gives focus back to its opener', async () => {
  const opener = () => screen.getByRole('button', { name: 'Opener' });
  const { component } = render(LayersHarness, { scenario: 'drawer', drawerShown: false });
  opener().focus();
  component.$set({ drawerShown: true });
  await tick();
  await tick();
  expect(document.activeElement).not.toBe(opener());
  component.$set({ drawerShown: false });
  await tick();
  expect(document.activeElement).toBe(opener());
});

test('a context menu inside a popover can choose an item', async () => {
  render(LayersHarness, { scenario: 'popover' });
  await tick();
  await fireEvent.contextMenu(screen.getByText('Right-click here'), { clientX: 10, clientY: 10 });
  await tick();
  await tick();
  const item = screen.getByRole('menuitem', { name: 'Rename' });
  await fireEvent.pointerDown(item);
  await tick();
  await fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
  await tick();
  expect(screen.getByTestId('chosen').textContent).toBe('rename');
});

test('Menu reaches checked items with the arrows, and ArrowDown on the trigger opens it', async () => {
  render(Menu, {
    label: 'View',
    items: [
      { value: 'list', label: 'List', checked: true },
      { value: 'grid', label: 'Grid', checked: false },
    ],
  });
  const trigger = screen.getByRole('button', { name: 'View' });
  trigger.focus();
  await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  await tick();
  await tick();
  expect(document.activeElement?.textContent?.trim()).toBe('List');
  await fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' });
  expect(document.activeElement?.textContent?.trim()).toBe('Grid');
});

test('Tooltip shows when the element it wraps gets keyboard focus', async () => {
  const { container } = render(Tooltip, { text: 'Delete' });
  const wrapper = container.querySelector('[data-ui-tooltip-anchor]');
  const button = document.createElement('button');
  button.textContent = 'x';
  wrapper.appendChild(button);
  button.focus();
  await tick();
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('Delete');
  button.blur();
});

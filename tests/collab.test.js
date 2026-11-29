import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import AvatarGroup from '../src/components/AvatarGroup.svelte';
import NotificationCenter from '../src/components/NotificationCenter.svelte';
import PasswordField from '../src/components/PasswordField.svelte';
import Tour from '../src/components/Tour.svelte';
import { characterKinds, passwordStrength } from '../src/password.js';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

// Transitions finish on the next microtask in tests/setup.js; a few turns let an exit remove its node.
async function settle() {
  for (let i = 0; i < 6; i += 1) await tick();
}

describe('password strength', () => {
  test('length counts first, then a mix of kinds', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('Ab1!')).toBeLessThanOrEqual(1);
    expect(passwordStrength('mellow river')).toBe(2);
    expect(passwordStrength('mellow river 42')).toBe(3);
    expect(passwordStrength('Mellow river, 42 stones')).toBe(4);
  });

  test('common words, runs and repeats are marked down', () => {
    expect(passwordStrength('Password1234!')).toBeLessThanOrEqual(1);
    expect(passwordStrength('aaaaaaaaaaaaaaaa')).toBe(0);
    expect(passwordStrength('mellow abcd river')).toBeLessThan(passwordStrength('mellow okra river'));
    expect(passwordStrength('mellow xxx river')).toBeLessThan(passwordStrength('mellow xyw river'));
  });

  test('characters in any script count as characters', () => {
    expect(characterKinds('пароль')).toBe(1);
    expect(characterKinds('Пароль 7')).toBe(4);
    // Eight Cyrillic letters are eight characters, not sixteen code units.
    expect(passwordStrength('лунаосень')).toBeGreaterThanOrEqual(1);
  });
});

describe('PasswordField', () => {
  test('the eye is a toggle with a steady name that switches the field type', async () => {
    render(PasswordField, { label: 'Password' });
    const field = screen.getByLabelText('Password');
    const eye = screen.getByRole('button', { name: 'Show password' });
    expect(field.getAttribute('type')).toBe('password');
    expect(field.getAttribute('autocomplete')).toBe('current-password');
    expect(eye.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(eye);
    expect(field.getAttribute('type')).toBe('text');
    expect(eye.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Show password' })).toBe(eye);
  });

  test('showing the password keeps focus and the caret in the field', async () => {
    render(PasswordField, { label: 'Password', value: 'secret words' });
    const field = screen.getByLabelText('Password');
    field.focus();
    field.setSelectionRange(3, 6);
    const eye = screen.getByRole('button', { name: 'Show password' });
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    eye.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    await fireEvent.click(eye);
    await tick();
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([3, 6]);
  });

  test('the strength word is said politely and describes the field', async () => {
    const { component } = render(PasswordField, {
      label: 'New password',
      strength: true,
      autocomplete: 'new-password',
    });
    const field = screen.getByLabelText('New password');
    expect(field.getAttribute('aria-describedby') ?? '').not.toMatch(/strength/);
    component.$set({ value: 'Mellow river, 42 stones' });
    await tick();
    const word = document.getElementById(
      field
        .getAttribute('aria-describedby')
        .split(' ')
        .find((id) => id.endsWith('strength')),
    );
    expect(word.getAttribute('aria-live')).toBe('polite');
    expect(word.textContent.trim()).toBe('Strength: Strong');
  });

  test('a host score and labels replace the built-in ones', async () => {
    render(PasswordField, {
      label: 'New password',
      strength: true,
      value: 'x',
      score: () => 2,
      strengthLabels: ['0', '1', 'Okay', '3', '4'],
    });
    expect(screen.getByText('Okay')).toBeTruthy();
  });

  test('requirements say met or not met in words', async () => {
    const { component } = render(PasswordField, {
      label: 'New password',
      requirements: [
        { label: 'At least 8 characters', test: (value) => value.length >= 8 },
        { label: 'A number', test: (value) => /\d/.test(value) },
      ],
    });
    const list = screen.getByRole('list');
    expect(list.textContent).toContain('At least 8 characters, not met');
    component.$set({ value: 'garden42' });
    await tick();
    expect(list.textContent).toContain('At least 8 characters, met');
    expect(list.textContent).toContain('A number, met');
    expect(screen.getByLabelText('New password').getAttribute('aria-describedby')).toContain(list.id);
  });

  test('an error replaces the hint and marks the field invalid', () => {
    render(PasswordField, { label: 'Password', hint: 'Caps Lock is off.', error: 'Wrong password' });
    const field = screen.getByLabelText('Password');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText('Caps Lock is off.')).toBeNull();
    expect(document.getElementById(field.getAttribute('aria-describedby')).textContent).toBe('Wrong password');
  });
});

describe('AvatarGroup', () => {
  const people = [
    'Ada Lovelace',
    'Grace Hopper',
    'Alan Turing',
    'Katherine Johnson',
    'Edsger Dijkstra',
    'Barbara Liskov',
  ].map((name, index) => ({ name, status: index === 4 ? 'online' : undefined }));

  test('one name for the group; the avatars are not read again', () => {
    render(AvatarGroup, { people, max: 2 });
    const group = screen.getByRole('group');
    expect(group.getAttribute('aria-label')).toBe('6 people: Ada Lovelace, Grace Hopper and 4 more');
    expect(within(group).queryAllByRole('img')).toHaveLength(0);
  });

  test('a short group lists every name', () => {
    render(AvatarGroup, { people: people.slice(0, 3) });
    expect(screen.getByRole('group').getAttribute('aria-label')).toBe(
      '3 people: Ada Lovelace, Grace Hopper and Alan Turing',
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('the overflow button opens a list of the rest, with status in words', async () => {
    render(AvatarGroup, { people, max: 3 });
    const more = screen.getByRole('button', { name: 'Show 3 more people' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(more);
    await settle();
    expect(more.getAttribute('aria-expanded')).toBe('true');
    const list = screen.getByRole('list', { name: 'People' });
    // What a screen reader hears: the row without its hidden picture.
    const spoken = (row) => {
      const copy = row.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };
    const rows = within(list).getAllByRole('listitem').map(spoken);
    expect(rows).toEqual(['Katherine Johnson', 'Edsger Dijkstra Online', 'Barbara Liskov']);
  });

  test('the stack overlaps on the start side, so it mirrors', () => {
    const { container } = render(DirHarness, { props: { component: AvatarGroup, props: { people, max: 3 } } });
    const stacked = container.querySelectorAll('[role="group"] > span > span');
    expect(stacked[0].className).not.toContain('-ms-');
    expect(stacked[1].className).toContain('-ms-2');
    // The first lies on top, so its status dot is not covered by the next.
    expect(Number(stacked[0].style.zIndex)).toBeGreaterThan(Number(stacked[1].style.zIndex));
  });
});

describe('NotificationCenter', () => {
  const now = Date.now();
  const items = [
    { id: 'a', title: 'Grace commented', body: 'Move the tomatoes?', time: now - 60000 },
    { id: 'b', title: 'Ada shared a note', time: now - 3600000 },
    { id: 'c', title: 'Sync finished', time: now - 7200000, read: true },
  ];

  test('the unread count is in the bell’s name', () => {
    render(NotificationCenter, { items });
    expect(screen.getByRole('button', { name: 'Notifications, 2 unread' })).toBeTruthy();
  });

  test('unread items come first, then the earlier ones, each said as unread or not', async () => {
    render(NotificationCenter, { items });
    await fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settle();
    const fresh = screen.getByRole('list', { name: 'New' });
    const earlier = screen.getByRole('list', { name: 'Earlier' });
    expect(within(fresh).getAllByRole('listitem')).toHaveLength(2);
    expect(within(fresh).getAllByRole('button')[0].textContent).toContain('Unread:');
    expect(within(earlier).getByRole('button').textContent).not.toContain('Unread');
    expect(earlier.textContent).toMatch(/ago/);
  });

  test('marking one read moves it and keeps focus on it; mark all reads the rest', async () => {
    const { component } = render(NotificationCenter, { items });
    const read = vi.fn();
    const readall = vi.fn();
    component.$on('read', read);
    component.$on('readall', readall);
    await fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settle();
    const fresh = screen.getByRole('list', { name: 'New' });
    await fireEvent.click(within(fresh).getAllByRole('button', { name: 'Mark as read' })[0]);
    await settle();
    expect(read.mock.calls[0][0].detail).toEqual({ id: 'a' });
    expect(document.activeElement.dataset.notification).toBe('a');
    expect(screen.getByRole('button', { name: 'Notifications, 1 unread' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await settle();
    expect(readall).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'New' })).toBeNull();
  });

  test('choosing an item marks it read and selects it', async () => {
    const { component } = render(NotificationCenter, { items });
    const select = vi.fn();
    component.$on('select', select);
    await fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settle();
    await fireEvent.click(screen.getByText('Ada shared a note').closest('button'));
    expect(select.mock.calls[0][0].detail.item.id).toBe('b');
    expect(screen.getByRole('button', { name: 'Notifications, 1 unread' })).toBeTruthy();
  });

  test('arrows, Home and End move between items', async () => {
    render(NotificationCenter, { items });
    await fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settle();
    const rows = [...document.querySelectorAll('[data-notification]')];
    rows[0].focus();
    await fireEvent.keyDown(rows[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(rows[1]);
    await fireEvent.keyDown(rows[1], { key: 'End' });
    expect(document.activeElement).toBe(rows[2]);
    await fireEvent.keyDown(rows[2], { key: 'Home' });
    expect(document.activeElement).toBe(rows[0]);
  });

  test('a growing count is announced once; the first count and reading stay quiet', async () => {
    const { component, container } = render(NotificationCenter, { items });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('');
    component.$set({ items: [{ id: 'd', title: 'New', time: now }, ...items] });
    await tick();
    expect(live.textContent).toBe('3 unread notifications');
    component.$set({ items: items.map((item) => ({ ...item, read: true })) });
    await tick();
    expect(live.textContent).toBe('3 unread notifications');
  });

  test('an item with href is a link, and no items is the empty words', async () => {
    const { component } = render(NotificationCenter, {
      items: [{ id: 'x', title: 'Open the note', href: '/notes/x', time: now }],
    });
    await fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settle();
    expect(screen.getByRole('link', { name: /Open the note/ }).getAttribute('href')).toBe('/notes/x');
    component.$set({ items: [] });
    await tick();
    expect(screen.getByText('You are all caught up.')).toBeTruthy();
  });
});

describe('Tour', () => {
  function targets() {
    const first = document.createElement('button');
    first.id = 'first';
    first.textContent = 'First';
    const second = document.createElement('div');
    second.id = 'second';
    document.body.append(first, second);
    return { first, second };
  }
  const steps = [
    { target: '#first', title: 'One', body: 'The first thing.' },
    { target: '#second', title: 'Two', body: 'The second thing.' },
    { target: '#missing', title: 'Three' },
  ];

  test('a step is a named modal card that takes focus and says where it is', async () => {
    const { first } = targets();
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    render(Tour, { steps, open: true });
    await settle();
    const card = screen.getByRole('dialog', { name: 'One' });
    expect(card.getAttribute('aria-modal')).toBe('true');
    expect(card.getAttribute('aria-describedby')).toBeTruthy();
    expect(card.textContent).toContain('Step 1 of 3');
    expect(document.activeElement).toBe(card);
    expect(first.isConnected).toBe(true);
  });

  test('Next, Back and Done move through the steps and dispatch', async () => {
    targets();
    const { component } = render(Tour, { steps, open: true });
    const change = vi.fn();
    const finish = vi.fn();
    component.$on('change', change);
    component.$on('finish', finish);
    await settle();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await settle();
    expect(change.mock.calls[0][0].detail).toEqual({ step: 1 });
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'Two' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await settle();
    expect(screen.getByRole('dialog', { name: 'One' })).toBeTruthy();
    component.$set({ step: 2 });
    await settle();
    // The last step has Done and no Skip.
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await settle();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('Escape skips and gives focus back to what had it', async () => {
    targets();
    const opener = document.createElement('button');
    opener.textContent = 'Start';
    document.body.append(opener);
    opener.focus();
    const { component } = render(Tour, { steps, open: true, step: 1 });
    const skip = vi.fn();
    component.$on('skip', skip);
    await settle();
    await fireEvent.keyDown(window, { key: 'Escape' });
    await settle();
    expect(skip.mock.calls[0][0].detail).toEqual({ step: 1 });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  test('Tab stays inside the card', async () => {
    targets();
    render(Tour, { steps, open: true, step: 1 });
    await settle();
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button');
    buttons.at(-1).focus();
    await fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(buttons[0]);
    await fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(buttons.at(-1));
  });

  test('a target out of view is scrolled to; a missing one leaves the card in the middle with no cut-out', async () => {
    const { second } = targets();
    second.getBoundingClientRect = () => ({ top: 2000, bottom: 2040, left: 10, right: 110, width: 100, height: 40 });
    second.scrollIntoView = vi.fn();
    const { component } = render(Tour, { steps, open: true, step: 1 });
    await settle();
    expect(second.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    const cutout = () => [...document.querySelectorAll('[data-ui-portal] div')].find((node) => node.style.boxShadow);
    expect(cutout()).toBeTruthy();
    component.$set({ step: 2 });
    await settle();
    expect(cutout()).toBeUndefined();
    expect(document.querySelector('[data-ui-portal] .bg-scrim')).toBeTruthy();
  });
});

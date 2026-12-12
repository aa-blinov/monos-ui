import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import CollapsingHeader from '../src/components/CollapsingHeader.svelte';
import PullToRefresh from '../src/components/PullToRefresh.svelte';
import SwipeRow from '../src/components/SwipeRow.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => cleanup());

// jsdom has no PointerEvent, so a mouse event carries the coordinates and the pointer fields are added to it.
function pointer(target, type, { x = 0, y = 0, id = 1, kind = 'touch' } = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: kind } });
  return fireEvent(target, event);
}

async function dragRow(foreground, dx, dy = 0) {
  await pointer(foreground, 'pointerdown', { x: 100, y: 100 });
  // Two steps: the first decides the axis, the second moves.
  await pointer(foreground, 'pointermove', { x: 100 + dx / 2, y: 100 + dy / 2 });
  await pointer(foreground, 'pointermove', { x: 100 + dx, y: 100 + dy });
  await pointer(foreground, 'pointerup', { x: 100 + dx, y: 100 + dy });
  await tick();
}

const start = [{ value: 'pin', label: 'Pin', tone: 'accent' }];
const end = [
  { value: 'delete', label: 'Delete', tone: 'danger' },
  { value: 'archive', label: 'Archive' },
];

function renderRow(props = {}) {
  const result = render(SwipeRow, { startActions: start, endActions: end, ...props });
  const foreground = result.container.querySelector('.ui-swipe-row > div.relative');
  return { ...result, foreground };
}

describe('SwipeRow', () => {
  test('the actions behind a closed row are hidden from the keyboard and assistive tech', () => {
    const { container } = renderRow();
    const strips = container.querySelectorAll('.ui-swipe-row > [aria-hidden="true"]');
    expect(strips).toHaveLength(2);
    for (const button of container.querySelectorAll('.ui-swipe-row > [aria-hidden] button')) {
      expect(button.tabIndex).toBe(-1);
    }
  });

  test('every action is in the More actions menu, so no swipe is needed', async () => {
    const { component } = renderRow();
    const action = vi.fn();
    component.$on('action', action);
    await fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await tick();
    const items = screen.getAllByRole('menuitem').map((item) => item.textContent.trim());
    expect(items).toEqual(['Pin', 'Delete', 'Archive']);
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(action.mock.calls[0][0].detail).toEqual({ value: 'archive', side: 'end' });
  });

  test('a short sideways drag snaps the row open and uncovers that side', async () => {
    const { component, foreground, container } = renderRow();
    const opened = vi.fn();
    component.$on('open', opened);
    await dragRow(foreground, 100);
    expect(opened.mock.calls[0][0].detail).toEqual({ side: 'start' });
    expect(container.querySelector('.ui-swipe-row').dataset.open).toBe('start');
    const pin = screen.getByRole('button', { name: 'Pin' });
    expect(pin.tabIndex).toBe(0);
    expect(foreground.style.transform).toBe('translateX(76px)');
  });

  test('a long drag runs the outer action and closes', async () => {
    const { component, foreground, container } = renderRow();
    const action = vi.fn();
    component.$on('action', action);
    await dragRow(foreground, -300);
    expect(action.mock.calls[0][0].detail).toEqual({ value: 'delete', side: 'end' });
    expect(container.querySelector('.ui-swipe-row').dataset.open).toBeUndefined();
  });

  test('a vertical move is left to the scroll', async () => {
    const { foreground, container } = renderRow();
    await dragRow(foreground, 20, 120);
    expect(container.querySelector('.ui-swipe-row').dataset.open).toBeUndefined();
    expect(foreground.style.transform).toBe('');
  });

  test('a side with no actions does not move', async () => {
    const { foreground, container } = renderRow({ startActions: [] });
    await dragRow(foreground, 120);
    expect(container.querySelector('.ui-swipe-row').dataset.open).toBeUndefined();
  });

  test('in right-to-left text a drag to the right uncovers the end actions', async () => {
    const { container } = render(DirHarness, {
      props: { component: SwipeRow, props: { startActions: start, endActions: end } },
    });
    const foreground = container.querySelector('.ui-swipe-row > div.relative');
    await dragRow(foreground, 160);
    expect(container.querySelector('.ui-swipe-row').dataset.open).toBe('end');
    // The row moves right on screen, the way the finger went.
    expect(foreground.style.transform).toMatch(/translateX\(\d/);
  });

  test('Escape closes an open row, and a press on it closes it without opening the row', async () => {
    const { foreground, container, component } = renderRow({ open: 'end' });
    await tick();
    const root = container.querySelector('.ui-swipe-row');
    expect(root.dataset.open).toBe('end');
    await fireEvent.keyDown(root, { key: 'Escape' });
    expect(root.dataset.open).toBeUndefined();
    component.$set({ open: 'start' });
    await tick();
    const clicked = vi.fn();
    foreground.addEventListener('click', clicked);
    await fireEvent.click(foreground.querySelector('.min-w-0'));
    expect(root.dataset.open).toBeUndefined();
    expect(clicked).not.toHaveBeenCalled();
  });
});

function touch(target, type, y, x = 50) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : [{ clientX: x, clientY: y }] });
  target.dispatchEvent(event);
  return event;
}

async function pullBy(box, distance, x = 0) {
  touch(box, 'touchstart', 10);
  touch(box, 'touchmove', 10 + distance / 2, 50 + x / 2);
  const last = touch(box, 'touchmove', 10 + distance, 50 + x);
  touch(box, 'touchend', 10 + distance);
  await tick();
  return last;
}

describe('PullToRefresh', () => {
  const region = () => screen.getByRole('region', { name: 'Notes' });

  test('a pull past the threshold refreshes and says so', async () => {
    const { component, container } = render(PullToRefresh, { label: 'Notes' });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    const move = await pullBy(region(), 400);
    expect(move.defaultPrevented).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(region().getAttribute('aria-busy')).toBe('true');
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('Refreshing');
    component.$set({ refreshing: false });
    await tick();
    expect(live.textContent).toBe('Updated');
    expect(region().getAttribute('aria-busy')).toBeNull();
  });

  // A moved box counts toward its scroller's overflow: held open while refreshing,
  // it gave a list that just fits a scrollbar, which took width and shifted every row.
  test('the content held open while refreshing sits in a clip, not straight in the scroller', async () => {
    const { component } = render(PullToRefresh, { label: 'Notes' });
    component.refresh();
    await tick();
    const moved = region().querySelector('[style*="translateY"]');
    expect(moved).toBeTruthy();
    expect(moved.parentElement).not.toBe(region());
    expect(moved.parentElement.classList.contains('ui-pull-clip')).toBe(true);
  });

  test('a short pull springs back without refreshing', async () => {
    const { component } = render(PullToRefresh, { label: 'Notes' });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    await pullBy(region(), 30);
    expect(refresh).not.toHaveBeenCalled();
  });

  test('an upward or sideways move is the page scroll, not a pull', async () => {
    const { component } = render(PullToRefresh, { label: 'Notes' });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    const up = await pullBy(region(), -200);
    expect(up.defaultPrevented).toBe(false);
    const sideways = await pullBy(region(), 40, 300);
    expect(sideways.defaultPrevented).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  test('a box scrolled down does not pull', async () => {
    const { component } = render(PullToRefresh, { label: 'Notes' });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    region().scrollTop = 80;
    await pullBy(region(), 400);
    expect(refresh).not.toHaveBeenCalled();
  });

  test('with windowScroll the page scrolls itself and a pull at its top refreshes', async () => {
    const { component, container } = render(PullToRefresh, { label: 'Notes', windowScroll: true });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    expect(container.querySelector('.ui-pull-box')).toBeNull();
    expect(document.documentElement.classList.contains('ui-pull-window')).toBe(true);
    await pullBy(region(), 400);
    expect(refresh).toHaveBeenCalledTimes(1);
    cleanup();
    expect(document.documentElement.classList.contains('ui-pull-window')).toBe(false);
  });

  test('with windowScroll a page scrolled down does not pull', async () => {
    const { component } = render(PullToRefresh, { label: 'Notes', windowScroll: true });
    const refresh = vi.fn();
    component.$on('refresh', refresh);
    Object.defineProperty(window, 'scrollY', { value: 80, configurable: true });
    try {
      await pullBy(region(), 400);
      expect(refresh).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    }
  });

  test('onRefresh is waited for, and refresh() starts the same from a button', async () => {
    let finish;
    const onRefresh = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    const { component } = render(PullToRefresh, { label: 'Notes', onRefresh });
    void component.refresh();
    await tick();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(region().getAttribute('aria-busy')).toBe('true');
    finish();
    await vi.waitFor(() => expect(region().getAttribute('aria-busy')).toBeNull());
  });
});

describe('CollapsingHeader', () => {
  function rects(heading, bar, headingBottom) {
    heading.getBoundingClientRect = () => ({ top: headingBottom - 32, bottom: headingBottom, height: 32 });
    bar.getBoundingClientRect = () => ({ top: 0, bottom: 52, height: 52 });
  }

  test('the large title is the one heading; the small one is for the eye', () => {
    render(CollapsingHeader, { title: 'Settings' });
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy();
    const small = document.querySelector('.ui-collapsing-title');
    expect(small.getAttribute('aria-hidden')).toBe('true');
    expect(small.className).toContain('opacity-0');
  });

  test('the bar shows the small title once the large one has scrolled under it', async () => {
    const { container } = render(CollapsingHeader, { title: 'Settings' });
    const bar = container.querySelector('.sticky');
    const heading = screen.getByRole('heading', { level: 1 });
    rects(heading, bar, 120);
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(bar.dataset.collapsed).toBeUndefined());
    rects(heading, bar, 40);
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(bar.dataset.collapsed).toBe('true'));
    expect(document.querySelector('.ui-collapsing-title').className).toContain('opacity-100');
  });

  test('a scrolling box can be the one it follows', async () => {
    const box = document.createElement('div');
    document.body.appendChild(box);
    const { container } = render(CollapsingHeader, { title: 'Inbox', scrollTarget: box });
    const bar = container.querySelector('.sticky');
    rects(screen.getByRole('heading', { level: 1 }), bar, 10);
    box.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(bar.dataset.collapsed).toBe('true'));
    box.remove();
  });

  test('the back button dispatches back', async () => {
    const { component } = render(CollapsingHeader, { title: 'Inbox', back: true, backLabel: 'Folders' });
    const back = vi.fn();
    component.$on('back', back);
    await fireEvent.click(screen.getByRole('button', { name: 'Folders' }));
    expect(back).toHaveBeenCalled();
  });
});

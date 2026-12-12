import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import SwipeDeckHarness from './fixtures/SwipeDeckHarness.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// jsdom has no TouchEvent, so a plain bubbling event carries the touches.
function touch(target, type, x, y) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] });
  target.dispatchEvent(event);
  return event;
}

async function pull(card, dx, dy = 0) {
  touch(card, 'touchstart', 100, 100);
  touch(card, 'touchmove', 100 + dx / 2, 100 + dy / 2);
  touch(card, 'touchmove', 100 + dx, 100 + dy);
  await tick();
}

const front = () => document.querySelector('[data-front="1"]');

test('only the first two cards render, the behind one inert', () => {
  render(SwipeDeckHarness, { props: { items: ['a', 'b', 'c'] } });
  expect(screen.getByText(/a/)).toBeTruthy();
  expect(screen.getByText(/b/)).toBeTruthy();
  expect(screen.queryByText(/c/)).toBeNull();
  const behind = document.querySelector('.ui-deck-behind');
  expect(behind.inert === true || behind.hasAttribute('inert')).toBe(true);
  expect(behind.getAttribute('aria-hidden')).toBe('true');
  // The behind card renders after the front one in the stack, so the front
  // card has to win by z-index or it paints underneath its own shadow.
  expect(document.querySelector('.ui-deck-front').className).toContain('z-[1]');
});

test('a pull past the threshold flies and fires action with the front item', async () => {
  vi.useFakeTimers();
  const { component } = render(SwipeDeckHarness, { props: { items: ['a', 'b'], flyMs: 50 } });
  const onAction = vi.fn();
  component.$on('action', onAction);
  await pull(front(), 200);
  touch(front(), 'touchend', 300, 100);
  await vi.advanceTimersByTimeAsync(60);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction.mock.calls[0][0].detail).toEqual({ direction: 'right', item: 'a', index: 0 });
});

test('a short pull springs back without an action', async () => {
  const { component } = render(SwipeDeckHarness, { props: { items: ['a', 'b'] } });
  const onAction = vi.fn();
  component.$on('action', onAction);
  await pull(front(), 40);
  touch(front(), 'touchend', 140, 100);
  await tick();
  expect(onAction).not.toHaveBeenCalled();
  expect(document.querySelector('.off').textContent).toBe('0');
});

test('a vertical pull is the card scroll, not a swipe', async () => {
  const { component } = render(SwipeDeckHarness, { props: { items: ['a', 'b'] } });
  const onAction = vi.fn();
  component.$on('action', onAction);
  await pull(front(), 30, 200);
  touch(front(), 'touchend', 130, 300);
  await tick();
  expect(onAction).not.toHaveBeenCalled();
});

test('act() flies the front card the same way a pull does', async () => {
  vi.useFakeTimers();
  const { component } = render(SwipeDeckHarness, { props: { items: ['a', 'b'], flyMs: 50 } });
  const onAction = vi.fn();
  component.$on('action', onAction);
  component.act('left');
  // A second call while flying does nothing.
  component.act('right');
  await vi.advanceTimersByTimeAsync(60);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction.mock.calls[0][0].detail.direction).toBe('left');
});

test('the slot hears the pull as offset and lift follows', async () => {
  render(SwipeDeckHarness, { props: { items: ['a', 'b'] } });
  await pull(front(), 46);
  expect(document.querySelector('[data-front="1"] .off').textContent).toBe('46');
  const root = document.querySelector('.ui-swipe-deck');
  expect(root.style.getPropertyValue('--lift')).toBe('0.5');
  expect(root.getAttribute('data-dragging')).toBe('true');
  await fireEvent.touchEnd(front());
});

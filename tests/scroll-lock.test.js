import { afterEach, expect, test } from 'vitest';
import { lockScroll, unlockScroll } from '../src/scroll-lock.js';

// jsdom lays nothing out, so the root's width is set by hand: a 1009px root in
// a 1024px window is a page with a 15px scrollbar.
function withScrollbar(gap) {
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => 1024 - gap });
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
}

afterEach(() => {
  delete document.documentElement.clientWidth;
  document.body.removeAttribute('style');
});

test('the page keeps its width while locked: the scrollbar it hides is padded back', () => {
  withScrollbar(15);
  document.body.style.paddingRight = '4px';
  lockScroll();
  expect(document.body.style.overflow).toBe('hidden');
  expect(document.body.style.paddingRight).toBe('19px');
  // A second overlay neither pads again nor frees the page when it goes.
  lockScroll();
  expect(document.body.style.paddingRight).toBe('19px');
  unlockScroll();
  expect(document.body.style.overflow).toBe('hidden');
  unlockScroll();
  expect(document.body.style.overflow).toBe('');
  expect(document.body.style.paddingRight).toBe('4px');
});

test('a page whose scrollbar takes no space is not padded', () => {
  withScrollbar(0);
  lockScroll();
  expect(document.body.style.paddingRight).toBe('');
  unlockScroll();
});

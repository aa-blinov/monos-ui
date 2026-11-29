import { afterEach, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import BottomSheet from '../src/components/BottomSheet.svelte';
import CommandPalette from '../src/components/CommandPalette.svelte';
import Drawer from '../src/components/Drawer.svelte';
import Lightbox from '../src/components/Lightbox.svelte';
import Modal from '../src/components/Modal.svelte';
import { lockScroll, unlockScroll } from '../src/scroll-lock.js';

// jsdom lays nothing out, so the root's width is set by hand: a 1009px root in
// a 1024px window is a page with a 15px scrollbar.
function withScrollbar(gap) {
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => 1024 - gap });
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
}

afterEach(() => {
  cleanup();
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

// The page used to be freed the moment `open` turned false, while the overlay
// still faded out: the scrollbar came back and the fixed overlay narrowed under
// the eye. Records come in order, so the unlock has to follow the removal.
test.each([
  ['Modal', Modal, { title: 'Rename' }],
  ['Drawer', Drawer, { title: 'Filters' }],
  ['BottomSheet', BottomSheet, { title: 'Share' }],
  ['CommandPalette', CommandPalette, { label: 'Commands', items: [] }],
  ['Lightbox', Lightbox, { label: 'Garden', items: [{ src: '/a.jpg', alt: 'A garden bed' }] }],
])('%s keeps the page locked until its exit has finished', async (_, Component, props) => {
  const { component } = render(Component, { ...props, open: true });
  for (let i = 0; i < 4; i += 1) await tick();
  const overlay = document.querySelector('[aria-modal="true"]');
  expect(overlay).toBeTruthy();
  expect(document.body.style.overflow).toBe('hidden');

  const events = [];
  const read = (records) => {
    for (const record of records) {
      if (record.type === 'attributes' && /overflow: hidden/.test(record.oldValue || '')) events.push('unlocked');
      if ([...record.removedNodes].some((node) => node === overlay || node.contains?.(overlay))) events.push('removed');
    }
  };
  const observer = new MutationObserver(read);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['style'],
    attributeOldValue: true,
  });
  component.$set({ open: false });
  for (let i = 0; i < 8; i += 1) await tick();
  read(observer.takeRecords());
  observer.disconnect();
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.body.style.overflow).toBe('');
  expect(events).toEqual(['removed', 'unlocked']);
});

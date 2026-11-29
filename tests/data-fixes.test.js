import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import AudioPlayer from '../src/components/AudioPlayer.svelte';
import Carousel from '../src/components/Carousel.svelte';
import Pagination from '../src/components/Pagination.svelte';
import { formatRelative, nextChange } from '../src/components/RelativeTime.svelte';
import Table from '../src/components/Table.svelte';
import Tabs from '../src/components/Tabs.svelte';
import VideoPlayer from '../src/components/VideoPlayer.svelte';
import { slotIndex } from '../src/sortable.js';

afterEach(() => cleanup());

const NOW = Date.UTC(2026, 0, 15, 12, 0, 0);
const at = (seconds) => NOW + seconds * 1000;
const say = (seconds) => formatRelative(at(seconds), NOW, 'en');

describe('formatRelative', () => {
  test('a count that rounds up to a whole larger unit is said in that unit', () => {
    expect(say(3590)).toBe('in 1 hour');
    expect(say(23.7 * 3600)).toBe('tomorrow');
    expect(say(-6.6 * 86400)).toBe('last week');
    expect(say(-59)).toBe('59 seconds ago');
    expect(say(-30 * 60)).toBe('30 minutes ago');
  });

  test('halves round the same way ahead and ago', () => {
    expect(say(-36 * 3600)).toBe('2 days ago');
    expect(say(36 * 3600)).toBe('in 2 days');
    expect(say(-0.4)).toBe('now');
  });
});

describe('RelativeTime refresh', () => {
  test('refreshes when the rounded count next changes, not on a flat hour', () => {
    // One hour and one second ago says "1 hour ago" until 1h30m.
    expect(nextChange(at(-3601), NOW)).toBe((5400 - 3601) * 1000);
    // In 1.2 hours says "in 1 hour" until it drops to "in 59 minutes".
    expect(nextChange(at(1.2 * 3600), NOW)).toBe((1.2 * 3600 - 3570) * 1000);
    expect(nextChange(at(-20), NOW)).toBe(10_000);
    expect(nextChange(at(-400 * 86400), NOW)).toBeLessThanOrEqual(86_400_000);
  });
});

describe('Pagination', () => {
  test('shows the one page a gap would hide instead of an ellipsis', () => {
    render(Pagination, { page: 4, pages: 10 });
    expect(screen.getByRole('button', { name: '2' })).toBeTruthy();
    const nav = screen.getByRole('navigation');
    expect(nav.textContent.match(/…/g)).toHaveLength(1);
  });
});

describe('Table without rowKey', () => {
  test('a checked row stays checked when the sort changes', async () => {
    const columns = [{ key: 'n', label: 'N', sortable: true }];
    const rows = [{ n: 'b' }, { n: 'a' }];
    const { component } = render(Table, { columns, rows, selectable: true, rowKey: 'missing', selected: [0] });
    component.$set({ sort: { key: 'n', direction: 'asc' } });
    await tick();
    const boxes = screen.getAllByRole('checkbox').slice(1);
    const checkedRow = boxes.find((box) => box.checked).closest('tr');
    expect(checkedRow.textContent).toContain('b');
  });
});

describe('closable Tabs', () => {
  const items = [
    { id: 'one', label: 'One' },
    { id: 'two', label: 'Two' },
  ];

  test('Delete on a tab closes it and the tab list owns only tabs', async () => {
    const { component, container } = render(Tabs, { items, value: 'one', closable: true });
    const closed = vi.fn();
    component.$on('close', closed);
    const tab = screen.getByRole('tab', { name: 'One' });
    expect(tab.getAttribute('aria-keyshortcuts')).toBe('Delete');
    await fireEvent.keyDown(tab, { key: 'Delete' });
    expect(closed).toHaveBeenCalledWith(expect.objectContaining({ detail: 'one' }));
    const list = container.querySelector('[role="tablist"]');
    const owned = [...list.querySelectorAll('button')].filter((button) => !button.closest('[aria-hidden="true"]'));
    expect(owned.every((button) => button.getAttribute('role') === 'tab')).toBe(true);
    const cross = [...list.querySelectorAll('button[aria-hidden="true"]')];
    expect(cross).toHaveLength(2);
    expect(cross.every((button) => button.tabIndex === -1)).toBe(true);
  });
});

describe('media sources', () => {
  const sources = [
    { src: 'a.webm', type: 'video/webm' },
    { src: 'b.mp4', type: 'video/mp4' },
  ];

  test('the video shows its error once the last source fails', async () => {
    const { container } = render(VideoPlayer, { sources, label: 'Clip', errorLabel: 'Cannot play' });
    const tags = container.querySelectorAll('source');
    await fireEvent.error(tags[0]);
    expect(screen.queryByText('Cannot play')).toBeNull();
    await fireEvent.error(tags[1]);
    expect(screen.getByText('Cannot play')).toBeTruthy();
  });

  test('the audio shows its error once the last source fails', async () => {
    const { container } = render(AudioPlayer, {
      sources: [{ src: 'a.ogg', type: 'audio/ogg' }],
      label: 'Memo',
      errorLabel: 'Cannot play',
    });
    await fireEvent.error(container.querySelector('source'));
    expect(screen.getByText('Cannot play')).toBeTruthy();
  });
});

describe('right-to-left geometry', () => {
  test('a horizontal drag counts rows passed leftwards in right-to-left text', () => {
    // Visual order, right to left: A at 200, B at 100, C at 0.
    const rows = [200, 100, 0].map((left) => {
      const element = document.createElement('div');
      element.getBoundingClientRect = () => ({ left, top: 0, width: 100, height: 40, right: left + 100, bottom: 40 });
      return element;
    });
    // A carried a little to the left stays first; carried past B's middle it is second.
    expect(slotIndex(rows, 0, { x: 230, y: 20 }, true, true)).toBe(0);
    expect(slotIndex(rows, 0, { x: 140, y: 20 }, true, true)).toBe(1);
    expect(slotIndex(rows, 0, { x: 10, y: 20 }, true, true)).toBe(2);
  });

  test('a carousel with three slides in view keeps its controls in right-to-left text', async () => {
    const descriptors = ['offsetLeft', 'offsetWidth', 'scrollWidth', 'clientWidth'].map((name) => [
      name,
      Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
    ]);
    const slideIndex = (element) =>
      element.hasAttribute('data-carousel-slide')
        ? [...element.parentElement.querySelectorAll('[data-carousel-slide]')].indexOf(element)
        : -1;
    const isTrack = (element) => Boolean(element.querySelector(':scope > [data-carousel-slide]'));
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
      configurable: true,
      get() {
        const index = slideIndex(this);
        return index < 0 ? 0 : 300 - (index + 1) * 100;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get() {
        return slideIndex(this) < 0 ? (isTrack(this) ? 300 : 0) : 100;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get() {
        return isTrack(this) ? 500 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return isTrack(this) ? 300 : 0;
      },
    });
    try {
      const wrapper = document.createElement('div');
      wrapper.dir = 'rtl';
      document.body.append(wrapper);
      render(Carousel, {
        target: wrapper,
        props: { items: ['1', '2', '3', '4', '5'], label: 'Notes', slideClass: 'w-1/3' },
      });
      await tick();
      await Promise.resolve();
      await tick();
      expect(screen.getByRole('button', { name: 'Next slide' })).toBeTruthy();
      expect(screen.getAllByRole('button', { name: /Go to slide/ })).toHaveLength(3);
      wrapper.remove();
    } finally {
      for (const [name, descriptor] of descriptors) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else delete HTMLElement.prototype[name];
      }
    }
  });
});

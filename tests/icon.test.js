import { afterEach, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import Icon from '../src/components/Icon.svelte';

afterEach(() => cleanup());

test('a known name draws its path at the size asked', () => {
  const { container } = render(Icon, { props: { name: 'search', size: 24 } });
  const svg = container.querySelector('svg');
  expect(svg.getAttribute('width')).toBe('24');
  expect(svg.getAttribute('height')).toBe('24');
  expect(svg.querySelector('circle')).not.toBeNull();
  expect(svg.getAttribute('aria-hidden')).toBe('true');
});

test('every name in the set draws something', () => {
  const names = [
    'grid',
    'search',
    'eye',
    'check',
    'plus',
    'alert',
    'file',
    'audio',
    'list',
    'feed',
    'folder',
    'user',
    'video',
    'link',
    'refresh',
    'expand',
    'collapse',
    'send',
    'deck',
    'chevron',
    'bookmark',
    'share',
    'close',
    'back',
    'forward',
    'trash',
    'download',
    'copy',
    'external',
    'settings',
    'filter',
    'unread',
    'qr',
  ];
  for (const name of names) {
    const { container } = render(Icon, { props: { name } });
    expect(container.querySelector('svg').childNodes.length, name).toBeGreaterThan(0);
    cleanup();
  }
});

test('an unknown name draws an empty mark at the default size', () => {
  const { container } = render(Icon, { props: { name: 'nope' } });
  const svg = container.querySelector('svg');
  expect(svg.childNodes.length).toBe(0);
  expect(svg.getAttribute('width')).toBe('16');
});

test('a class on the host reaches the svg', () => {
  const { container } = render(Icon, { props: { name: 'check', class: 'text-accent-text' } });
  expect(container.querySelector('svg').className.baseVal).toContain('text-accent-text');
});

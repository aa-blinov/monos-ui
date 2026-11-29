import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import FormHarness from './fixtures/FormHarness.svelte';

afterEach(() => cleanup());

// What a native form (and a SvelteKit form action) would send.
test('every custom control sends its value with a native form', () => {
  render(FormHarness);
  const data = new FormData(screen.getByTestId('form'));
  expect(data.get('folder')).toBe('work');
  expect(data.get('owner')).toBe('home');
  expect(data.getAll('labels')).toEqual(['work', 'home']);
  expect(data.get('due')).toBe('2026-03-10');
  expect(data.get('trip-start')).toBe('2026-03-01');
  expect(data.get('trip-end')).toBe('2026-03-05');
  expect(data.get('tint')).toBe('var(--ui-accent)');
  expect(data.get('score')).toBe('4');
  expect(data.getAll('tags')).toEqual(['garden', 'spring']);
  expect(data.get('sync')).toBe('on');
  expect(data.has('share')).toBe(false);
  expect(data.get('size')).toBe('14');
  // The plain value, not the grouped or localised text the field shows.
  expect(data.get('count')).toBe('1234567');
  expect(data.get('at')).toBe('21:30');
  expect(data.has('pin')).toBe(false);
  expect(data.get('agree')).toBe('on');
  expect(data.has('news')).toBe(false);
});

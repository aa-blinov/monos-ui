// West of Greenwich, where midnight UTC is still the evening before. Set before
// any date is made; Node applies a new TZ to Date and Intl at once.
process.env.TZ = 'America/New_York';

import { afterEach, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import ArticleMeta from '../src/components/ArticleMeta.svelte';

afterEach(() => cleanup());

test('the time zone really is west of UTC here, or the tests below prove nothing', () => {
  expect(new Date('2026-03-01T00:00:00Z').getDate()).toBe(28);
});

test('a calendar date is written as that day, whatever the reader’s time zone', () => {
  render(ArticleMeta, { published: '2026-03-01', locale: 'en-US' });
  const time = document.querySelector('time');
  expect(time.textContent).toBe('March 1, 2026');
  expect(time.getAttribute('datetime')).toBe('2026-03-01');
});

test('an update on the next calendar day is shown, and one on the same day is not', () => {
  render(ArticleMeta, { published: '2026-03-01', updated: '2026-03-02', locale: 'en-US' });
  expect([...document.querySelectorAll('time')].map((time) => time.textContent)).toEqual([
    'March 1, 2026',
    'March 2, 2026',
  ]);
  cleanup();
  render(ArticleMeta, { published: '2026-03-01', updated: '2026-03-01', locale: 'en-US' });
  expect(document.querySelectorAll('time')).toHaveLength(1);
});

test('a moment keeps its exact instant in datetime and is written in local time', () => {
  render(ArticleMeta, { published: '2026-03-01T02:00:00Z', locale: 'en-US' });
  const time = document.querySelector('time');
  // Two in the morning in UTC is still the last evening of February in New York.
  expect(time.textContent).toBe('February 28, 2026');
  expect(time.getAttribute('datetime')).toBe('2026-03-01T02:00:00.000Z');
});

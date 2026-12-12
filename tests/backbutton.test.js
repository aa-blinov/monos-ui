import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import BackButton from '../src/components/BackButton.svelte';
import BackButtonHarness from './fixtures/BackButtonHarness.svelte';

afterEach(() => cleanup());

test('a BackButton is a button with a chevron and the word', () => {
  render(BackButton);
  const button = screen.getByRole('button', { name: 'Back' });
  expect(button.tagName).toBe('BUTTON');
  expect(button.querySelector('svg')).not.toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
});

test('clicks are forwarded to the host', async () => {
  const { component } = render(BackButton);
  const onClick = vi.fn();
  component.$on('click', onClick);
  await fireEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('a custom label replaces the word, the slot replaces it entirely', () => {
  render(BackButton, { props: { label: 'All notes' } });
  expect(screen.getByRole('button', { name: 'All notes' })).not.toBeNull();
  cleanup();
  render(BackButtonHarness);
  expect(screen.getByRole('button', { name: 'Up a level' })).not.toBeNull();
});

test('with href it is a link that forwards clicks', async () => {
  const { component } = render(BackButton, { props: { href: '/notes' } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link');
  expect(link.getAttribute('href')).toBe('/notes');
  expect(screen.queryByRole('button')).toBeNull();
  await fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('a link to a new tab gets a safe rel unless the host gives one', () => {
  render(BackButton, { props: { href: 'https://example.com', target: '_blank' } });
  expect(screen.getByRole('link').getAttribute('rel')).toBe('noopener noreferrer');
  cleanup();
  render(BackButton, { props: { href: 'https://example.com', target: '_blank', rel: 'author' } });
  expect(screen.getByRole('link').getAttribute('rel')).toBe('author');
});

test('a disabled button is disabled; a disabled link has no href and swallows clicks', async () => {
  const { component } = render(BackButton, { props: { disabled: true } });
  const onClick = vi.fn();
  component.$on('click', onClick);
  const button = screen.getByRole('button');
  expect(button.disabled).toBe(true);
  cleanup();

  const second = render(BackButton, { props: { href: '/notes', disabled: true } });
  second.component.$on('click', onClick);
  const link = screen.getByRole('link');
  expect(link.hasAttribute('href')).toBe(false);
  expect(link.hasAttribute('disabled')).toBe(false);
  expect(link.getAttribute('aria-disabled')).toBe('true');
  expect(link.getAttribute('tabindex')).toBe('-1');
  await fireEvent.click(link);
  expect(onClick).not.toHaveBeenCalled();
});

import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import Button from '../src/components/Button.svelte';
import IconButton from '../src/components/IconButton.svelte';
import Link from '../src/components/Link.svelte';

afterEach(() => cleanup());

test('a Button with href is a link that looks like the button', () => {
  const button = render(Button, { props: { variant: 'secondary', size: 'lg' } });
  const buttonClass = button.container.querySelector('button').className;
  cleanup();

  render(Button, { props: { variant: 'secondary', size: 'lg', href: '/pricing' } });
  const link = screen.getByRole('link');
  expect(link.tagName).toBe('A');
  expect(link.getAttribute('href')).toBe('/pricing');
  // A link has no button type, and keeps every class the button has.
  expect(link.hasAttribute('type')).toBe(false);
  expect(link.className).toBe(buttonClass);
  expect(screen.queryByRole('button')).toBeNull();
});

test('a Button link forwards clicks and points buttonEl at the anchor', async () => {
  const { component } = render(Button, { props: { href: '#top' } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link');
  await fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(component.buttonEl).toBe(link);
});

test('a Button link opening a new tab gets a safe rel, unless the host gives one', () => {
  render(Button, { props: { href: 'https://example.com', target: '_blank' } });
  expect(screen.getByRole('link').getAttribute('rel')).toBe('noopener noreferrer');
  cleanup();
  render(Button, { props: { href: 'https://example.com', target: '_blank', rel: 'author' } });
  expect(screen.getByRole('link').getAttribute('rel')).toBe('author');
  cleanup();
  render(Button, { props: { href: '/report.pdf', download: 'report.pdf' } });
  expect(screen.getByRole('link').getAttribute('download')).toBe('report.pdf');
});

test('a disabled Button link has no href, says it is disabled, leaves the tab order and swallows clicks', async () => {
  const { component } = render(Button, { props: { href: '/pricing', disabled: true } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link');
  expect(link.hasAttribute('href')).toBe(false);
  expect(link.getAttribute('aria-disabled')).toBe('true');
  expect(link.getAttribute('tabindex')).toBe('-1');
  expect(link.className).toContain('opacity-30');
  await fireEvent.click(link);
  expect(onClick).not.toHaveBeenCalled();
});

test('a busy Button link keeps focus but goes nowhere', async () => {
  const { component } = render(Button, { props: { href: '/pricing', loading: true } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link');
  expect(link.hasAttribute('href')).toBe(false);
  expect(link.getAttribute('aria-disabled')).toBe('true');
  expect(link.getAttribute('aria-busy')).toBe('true');
  expect(link.getAttribute('tabindex')).toBe('0');
  await fireEvent.click(link);
  expect(onClick).not.toHaveBeenCalled();
});

test('an IconButton with href is a named link', async () => {
  const { component } = render(IconButton, { props: { label: 'Settings', href: '/settings' } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link', { name: 'Settings' });
  expect(link.getAttribute('href')).toBe('/settings');
  expect(link.hasAttribute('type')).toBe(false);
  await fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
  cleanup();

  const disabled = render(IconButton, { props: { label: 'Settings', href: '/settings', disabled: true } });
  const off = vi.fn();
  disabled.component.$on('click', off);
  const dead = screen.getByRole('link', { name: 'Settings' });
  expect(dead.hasAttribute('href')).toBe(false);
  expect(dead.getAttribute('aria-disabled')).toBe('true');
  expect(dead.getAttribute('tabindex')).toBe('-1');
  await fireEvent.click(dead);
  expect(off).not.toHaveBeenCalled();
});

test('a Link is an underlined anchor that forwards clicks', async () => {
  const { component } = render(Link, { props: { href: '/docs' } });
  const onClick = vi.fn((event) => event.preventDefault());
  component.$on('click', onClick);
  const link = screen.getByRole('link');
  expect(link.getAttribute('href')).toBe('/docs');
  expect(link.hasAttribute('target')).toBe(false);
  expect(link.className).toMatch(/(^|\s)underline(\s|$)/);
  await fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('a Link can underline on hover only', () => {
  render(Link, { props: { href: '/docs', underline: 'hover' } });
  const link = screen.getByRole('link');
  expect(link.className).not.toMatch(/(^|\s)underline(\s|$)/);
  expect(link.className).toContain('hover:underline');
});

test('an external Link opens a new tab safely and says so in words', () => {
  render(Link, { props: { href: 'https://example.com', external: true } });
  const link = screen.getByRole('link');
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  // The icon is only a picture; the words carry the warning.
  expect(link.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  expect(link.textContent).toContain('opens in a new tab');
  cleanup();

  render(Link, { props: { href: 'https://example.com', external: true, externalLabel: 'neuer Tab' } });
  expect(screen.getByRole('link').textContent).toContain('neuer Tab');
  expect(screen.getByRole('link').textContent).not.toContain('opens in a new tab');
});

test('an internal Link has no icon and no hidden words', () => {
  render(Link, { props: { href: '/docs' } });
  const link = screen.getByRole('link');
  expect(link.querySelector('svg')).toBeNull();
  expect(link.textContent).not.toContain('opens in a new tab');
});

test('a Button link writes download as an empty attribute for true and leaves it out for false', () => {
  render(Button, { props: { href: '/report.pdf', download: true } });
  expect(screen.getByRole('link').getAttribute('download')).toBe('');
  cleanup();
  render(Button, { props: { href: '/report.pdf', download: false } });
  expect(screen.getByRole('link').hasAttribute('download')).toBe(false);
  cleanup();
  render(Button, { props: { href: '/report.pdf', download: null } });
  expect(screen.getByRole('link').hasAttribute('download')).toBe(false);
});

test('a null href is no href: Button and IconButton stay buttons', () => {
  render(Button, { props: { href: null } });
  expect(screen.getByRole('button').tagName).toBe('BUTTON');
  expect(screen.queryByRole('link')).toBeNull();
  cleanup();
  render(IconButton, { props: { label: 'Settings', href: null } });
  expect(screen.getByRole('button', { name: 'Settings' }).tagName).toBe('BUTTON');
});

test('a disabled or busy filled Button link does not sink on press', () => {
  render(Button, { props: { href: '/pricing', disabled: true } });
  expect(screen.getByRole('link').className).not.toContain('active:scale-[0.98]');
  cleanup();
  render(Button, { props: { href: '/pricing', loading: true } });
  expect(screen.getByRole('link').className).not.toContain('active:scale-[0.98]');
  cleanup();
  render(Button, { props: { href: '/pricing' } });
  expect(screen.getByRole('link').className).toContain('active:scale-[0.98]');
});

test('a busy Button link can take focus', () => {
  render(Button, { props: { href: '/pricing', loading: true } });
  const link = screen.getByRole('link');
  link.focus();
  expect(document.activeElement).toBe(link);
});

test('a Button switches between link, disabled link and button at run time', async () => {
  const { component } = render(Button, { props: { href: '/pricing', disabled: true } });
  expect(screen.getByRole('link').hasAttribute('href')).toBe(false);

  component.$set({ disabled: false });
  await tick();
  const link = screen.getByRole('link');
  expect(link.getAttribute('href')).toBe('/pricing');
  expect(link.hasAttribute('role')).toBe(false);
  expect(link.hasAttribute('tabindex')).toBe(false);
  expect(link.hasAttribute('aria-disabled')).toBe(false);
  expect(component.buttonEl).toBe(link);

  component.$set({ href: undefined });
  await tick();
  const button = screen.getByRole('button');
  expect(button.tagName).toBe('BUTTON');
  expect(button.getAttribute('type')).toBe('button');
  expect(button.hasAttribute('href')).toBe(false);
  expect(component.buttonEl).toBe(button);
});

import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import CurrencyField from '../src/components/CurrencyField.svelte';
import PhoneField from '../src/components/PhoneField.svelte';
import TransferList from '../src/components/TransferList.svelte';
import StatusDot from '../src/components/StatusDot.svelte';
import ReadingProgress from '../src/components/ReadingProgress.svelte';
import BackToTop from '../src/components/BackToTop.svelte';
import Marquee from '../src/components/Marquee.svelte';
import ImageCompare from '../src/components/ImageCompare.svelte';
import JsonViewer from '../src/components/JsonViewer.svelte';
import AspectRatio from '../src/components/AspectRatio.svelte';
import SignaturePad from '../src/components/SignaturePad.svelte';
import Watermark from '../src/components/Watermark.svelte';

afterEach(cleanup);

describe('CurrencyField', () => {
  test('parses numeric input and formats on blur', async () => {
    const changes = [];
    const { component } = render(CurrencyField, { label: 'Budget', value: 1200, currency: 'USD', symbol: '$' });
    component.$on('change', (e) => changes.push(e.detail));
    const input = screen.getByLabelText('Budget');
    await fireEvent.focus(input);
    await fireEvent.input(input, { target: { value: '450.5' } });
    await fireEvent.blur(input);
    expect(changes.at(-1)).toBe(450.5);
  });

  test('clamps values to min and max', async () => {
    const changes = [];
    const { component } = render(CurrencyField, { label: 'Limit', min: 10, max: 100 });
    component.$on('change', (e) => changes.push(e.detail));
    const input = screen.getByLabelText('Limit');
    await fireEvent.focus(input);
    await fireEvent.input(input, { target: { value: '500' } });
    await fireEvent.blur(input);
    expect(changes.at(-1)).toBe(100);
  });
});

describe('PhoneField', () => {
  test('formats digits and emits e164 with dial code', async () => {
    const events = [];
    const { component } = render(PhoneField, { label: 'Phone', country: 'US' });
    component.$on('input', (e) => events.push(e.detail));
    const input = screen.getByLabelText('Phone');
    await fireEvent.input(input, { target: { value: '5551234567' } });
    expect(events.at(-1)).toEqual({ value: '5551234567', country: 'US', dial: '+1', e164: '+15551234567' });
  });
});

describe('TransferList', () => {
  const items = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];

  test('moves selected items between available and chosen panes', async () => {
    const changes = [];
    const { component } = render(TransferList, { items, value: ['a'] });
    component.$on('change', (e) => changes.push(e.detail));
    await fireEvent.click(screen.getByText('Beta'));
    await fireEvent.click(screen.getByRole('button', { name: /Move selected to Selected/ }));
    expect(changes.at(-1)).toEqual(['a', 'b']);
  });

  test('filters items by search query', async () => {
    render(TransferList, { items, value: [] });
    const search = screen.getByLabelText('Available Filter');
    await fireEvent.input(search, { target: { value: 'gam' } });
    expect(screen.getByText('Gamma')).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
  });
});

describe('StatusDot, ReadingProgress, BackToTop, Marquee, ImageCompare, JsonViewer', () => {
  test('StatusDot renders status role when labelled', () => {
    render(StatusDot, { status: 'online', label: 'Online', pulse: true });
    expect(screen.getByRole('status', { name: 'Online' })).toBeTruthy();
  });

  test('ReadingProgress renders progressbar', () => {
    render(ReadingProgress, { fixed: false });
    expect(screen.getByRole('progressbar', { name: 'Reading progress' })).toBeTruthy();
  });

  test('BackToTop renders inline when fixed is false', () => {
    render(BackToTop, { fixed: false });
    expect(screen.getByRole('button', { name: 'Back to top' })).toBeTruthy();
  });

  test('Marquee renders track', () => {
    const { container } = render(Marquee);
    expect(container.querySelector('.ui-marquee')).toBeTruthy();
  });

  test('ImageCompare slider responds to arrow keys', async () => {
    render(ImageCompare, { beforeSrc: '/a.jpg', afterSrc: '/b.jpg', value: 50 });
    const slider = screen.getByRole('slider', { name: 'Compare images' });
    await fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('55');
  });

  test('JsonViewer renders nested keys and values', () => {
    render(JsonViewer, { data: { ok: true, count: 3 }, name: 'root' });
    expect(screen.getByText('root')).toBeTruthy();
    expect(screen.getByText('true')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  test('AspectRatio sets aspect-ratio style', () => {
    const { container } = render(AspectRatio, { ratio: 4 / 3 });
    expect(container.firstElementChild.getAttribute('style')).toContain('aspect-ratio:');
  });

  test('SignaturePad renders canvas and clear button', () => {
    render(SignaturePad, { label: 'Sign here' });
    expect(screen.getByLabelText('Sign here')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
  });

  test('Watermark renders text tiles', () => {
    render(Watermark, { text: 'DRAFT' });
    expect(screen.getAllByText('DRAFT').length).toBeGreaterThan(0);
  });
});

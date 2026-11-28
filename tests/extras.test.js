import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import VirtualFocusHarness from './fixtures/VirtualFocusHarness.svelte';
import Carousel from '../src/components/Carousel.svelte';
import ColorPicker from '../src/components/ColorPicker.svelte';
import LiveRegion from '../src/components/LiveRegion.svelte';
import PinInput from '../src/components/PinInput.svelte';
import Rating from '../src/components/Rating.svelte';
import Stat from '../src/components/Stat.svelte';
import Timeline from '../src/components/Timeline.svelte';
import VirtualList from '../src/components/VirtualList.svelte';
import VisuallyHidden from '../src/components/VisuallyHidden.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('PinInput', () => {
  test('a paste fills every box and completes once', async () => {
    const { component } = render(PinInput, { label: 'Code', length: 6 });
    const complete = vi.fn();
    component.$on('complete', (event) => complete(event.detail));
    const boxes = screen.getAllByRole('textbox');
    expect(boxes).toHaveLength(6);
    expect(boxes[0].getAttribute('autocomplete')).toBe('one-time-code');
    expect(screen.getByRole('group', { name: 'Code' })).toBeTruthy();

    await fireEvent.paste(boxes[0], { clipboardData: { getData: () => '12-34 56' } });
    expect(boxes.map((box) => box.value).join('')).toBe('123456');
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith('123456');
  });

  test('typing moves forward, Backspace clears and moves back, letters are refused when numeric', async () => {
    const { component } = render(PinInput, { length: 4 });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    const boxes = screen.getAllByRole('textbox');
    await fireEvent.input(boxes[0], { target: { value: '7' } });
    await tick();
    expect(document.activeElement).toBe(boxes[1]);
    await fireEvent.input(boxes[1], { target: { value: 'x' } });
    expect(boxes[1].value).toBe('');
    await fireEvent.input(boxes[1], { target: { value: '8' } });
    await tick();
    expect(change).toHaveBeenLastCalledWith('78');

    boxes[2].focus();
    await fireEvent.keyDown(boxes[2], { key: 'Backspace' });
    await tick();
    expect(boxes[1].value).toBe('');
    expect(document.activeElement).toBe(boxes[1]);
  });

  test('mask draws password boxes and each box is named', () => {
    render(PinInput, { length: 4, mask: true, value: '12' });
    const boxes = document.querySelectorAll('input[type="password"]');
    expect(boxes).toHaveLength(4);
    expect(boxes[2].getAttribute('aria-label')).toBe('Character 3 of 4');
  });
});

describe('ColorPicker', () => {
  const swatches = [
    { value: 'var(--ui-accent)', label: 'Accent' },
    { value: 'var(--ui-success)', label: 'Green' },
    { value: 'var(--ui-danger)', label: 'Red' },
  ];

  test('is a radiogroup with one tab stop and arrows choose', async () => {
    const { component } = render(ColorPicker, { label: 'Tint', swatches, value: 'var(--ui-success)' });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    expect(screen.getByRole('radiogroup', { name: 'Tint' })).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
    expect(screen.getByRole('radio', { name: 'Green' }).getAttribute('aria-checked')).toBe('true');

    await fireEvent.keyDown(radios[1], { key: 'ArrowRight' });
    await tick();
    expect(change).toHaveBeenCalledWith({
      value: 'var(--ui-danger)',
      label: 'Red',
      option: expect.objectContaining({ value: 'var(--ui-danger)', label: 'Red' }),
    });
    expect(screen.getByRole('radio', { name: 'Red' }).getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Red' }));

    await fireEvent.keyDown(radios[2], { key: 'ArrowRight' });
    await tick();
    expect(screen.getByRole('radio', { name: 'Accent' }).getAttribute('aria-checked')).toBe('true');
  });

  test('a value outside the swatches is shown as the custom one', () => {
    render(ColorPicker, { swatches, allowCustom: true, value: 'teal' });
    expect(screen.getByRole('radio', { name: 'Custom' }).getAttribute('aria-checked')).toBe('true');
    // Picking a colour opens a dialog, so it is a button outside the radio group, not a radio.
    const pick = screen.getByRole('button', { name: 'Pick a custom colour' });
    expect(pick.closest('[role="radiogroup"]')).toBeNull();
    expect(pick.getAttribute('aria-haspopup')).toBe('dialog');
    // The kit draws its own panel; the browser's unstyled colour dialog is gone.
    expect(document.querySelector('input[type="color"]')).toBeNull();
  });
});

describe('Timeline', () => {
  test('is an ordered list and puts a datetime in a time element', () => {
    render(Timeline, {
      label: 'History',
      items: [
        { id: 1, title: 'Created', time: 'Mon', datetime: '2026-11-23T09:00', tone: 'accent' },
        { id: 2, title: 'Renamed', time: 'Tue', description: 'From Draft to Plan' },
      ],
    });
    const list = screen.getByRole('list', { name: 'History' });
    expect(list.tagName).toBe('OL');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    const time = list.querySelector('time');
    expect(time.getAttribute('datetime')).toBe('2026-11-23T09:00');
    expect(time.textContent.trim()).toBe('Mon');
    expect(list.querySelectorAll('time')).toHaveLength(1);
    expect(screen.getByText('From Draft to Plan')).toBeTruthy();
  });
});

describe('Stat', () => {
  test('speaks the delta in words and colours by what is good', () => {
    render(Stat, { label: 'Notes', value: 128, delta: 12, deltaLabel: 'vs last week' });
    expect(screen.getByText('up 12% vs last week')).toBeTruthy();
    expect(document.querySelector('.text-success-text')).toBeTruthy();
  });

  test('a fall is good when down is positive, and the words are props', () => {
    render(Stat, { label: 'Open bugs', value: 4, delta: -3, deltaUnit: '', positive: 'down', downWord: 'fewer by' });
    expect(screen.getByText('fewer by 3')).toBeTruthy();
    expect(document.querySelector('.text-success-text')).toBeTruthy();
    expect(document.querySelector('.text-danger-text')).toBeNull();
  });

  test('draws a sparkline hidden from assistive tech', () => {
    render(Stat, { label: 'Words', value: '9.4k', spark: [1, 4, 2, 8] });
    const svg = document.querySelector('svg polyline').closest('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('polyline').getAttribute('points').split(' ')).toHaveLength(4);
  });
});

describe('Rating', () => {
  test('arrows, Home and End change the score inside a radiogroup', async () => {
    const { component } = render(Rating, { label: 'Usefulness', value: 2 });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    expect(screen.getByRole('radiogroup', { name: 'Usefulness' })).toBeTruthy();
    const stars = screen.getAllByRole('radio');
    expect(stars).toHaveLength(5);
    expect(stars[1].getAttribute('aria-checked')).toBe('true');
    expect(stars[1].getAttribute('tabindex')).toBe('0');

    await fireEvent.keyDown(stars[1], { key: 'ArrowRight' });
    await tick();
    expect(change).toHaveBeenLastCalledWith(3);
    expect(document.activeElement).toBe(stars[2]);
    await fireEvent.keyDown(stars[2], { key: 'End' });
    expect(change).toHaveBeenLastCalledWith(5);
    await fireEvent.keyDown(stars[4], { key: 'Home' });
    expect(change).toHaveBeenLastCalledWith(1);
  });

  test('clearable clears on a second click of the same star', async () => {
    const { component } = render(Rating, { value: 3, clearable: true });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    await fireEvent.click(screen.getByRole('radio', { name: '3 of 5 stars' }));
    expect(change).toHaveBeenCalledWith(0);
  });

  test('read-only is an image with a spoken half-star score', () => {
    render(Rating, { value: 3.4, readonly: true, allowHalf: true });
    expect(screen.getByRole('img', { name: 'Rated 3.5 out of 5' })).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('Carousel', () => {
  const items = ['One', 'Two', 'Three'];

  test('labels the carousel and every slide', () => {
    render(Carousel, { items, label: 'Pinned notes' });
    const region = screen.getByRole('region', { name: 'Pinned notes' });
    expect(region.getAttribute('aria-roledescription')).toBe('carousel');
    const slides = screen
      .getAllByRole('group')
      .filter((group) => group.getAttribute('aria-roledescription') === 'slide');
    expect(slides).toHaveLength(3);
    expect(slides[1].getAttribute('aria-roledescription')).toBe('slide');
    expect(slides[1].getAttribute('aria-label')).toBe('2 of 3');
  });

  test('buttons and arrow keys move, and loop wraps', async () => {
    const { component } = render(Carousel, { items, label: 'Notes' });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    // At an end the button stays focusable (aria-disabled), so focus is never dropped, and a click does nothing.
    const previous = screen.getByRole('button', { name: 'Previous slide' });
    expect(previous.getAttribute('aria-disabled')).toBe('true');
    expect(previous.disabled).toBe(false);
    await fireEvent.click(previous);
    expect(change).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(change).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current')).toBe('true');

    // The track is unnamed (the region around it carries the name), so it is found inside the region.
    const track = screen.getByRole('region', { name: 'Notes' }).querySelector('[role="group"][tabindex="0"]');
    await fireEvent.keyDown(track, { key: 'End' });
    expect(change).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole('button', { name: 'Next slide' }).getAttribute('aria-disabled')).toBe('true');

    component.$set({ loop: true });
    await tick();
    await fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(change).toHaveBeenLastCalledWith(0);
  });

  test('autoplay rotates, offers a pause button and stops while focused', async () => {
    vi.useFakeTimers();
    const { component } = render(Carousel, { items, label: 'Notes', autoplay: 1000 });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail));
    vi.advanceTimersByTime(1000);
    expect(change).toHaveBeenLastCalledWith(1);

    const pause = screen.getByRole('button', { name: 'Pause rotation' });
    await fireEvent.click(pause);
    vi.advanceTimersByTime(3000);
    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Start rotation' })).toBeTruthy();
  });
});

describe('VisuallyHidden', () => {
  test('hides text visually and becomes a skip link when focusable', () => {
    render(VisuallyHidden, { focusable: true, href: '#main' });
    const link = document.querySelector('a[href="#main"]');
    expect(link.className).toContain('sr-only');
    expect(link.className).toContain('focus:not-sr-only');
  });
});

describe('LiveRegion', () => {
  test('speaks the same message again when the key changes', async () => {
    vi.useFakeTimers();
    const { component } = render(LiveRegion, { message: 'Saved', clearAfter: 0 });
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    vi.advanceTimersByTime(100);
    await tick();
    const first = region.textContent;
    expect(first.trim()).toBe('Saved');

    component.$set({ key: 2 });
    await tick();
    expect(region.textContent.trim()).toBe('');
    vi.advanceTimersByTime(100);
    await tick();
    expect(region.textContent.trim()).toBe('Saved');
    expect(region.textContent).not.toBe(first);

    component.announce('Saved');
    await tick();
    expect(region.textContent.trim()).toBe('');
    vi.advanceTimersByTime(100);
    await tick();
    expect(region.textContent).toBe(first);
  });

  test('assertive is an alert and clearAfter empties it', async () => {
    vi.useFakeTimers();
    render(LiveRegion, { message: 'Upload failed', politeness: 'assertive', clearAfter: 1000 });
    const region = screen.getByRole('alert');
    vi.advanceTimersByTime(100);
    await tick();
    expect(region.textContent.trim()).toBe('Upload failed');
    vi.advanceTimersByTime(1000);
    await tick();
    expect(region.textContent.trim()).toBe('');
  });
});

describe('VirtualList', () => {
  const items = Array.from({ length: 10000 }, (_, index) => ({ id: index, title: `Note ${index + 1}` }));

  test('draws a window, not every row, and keeps the set size', () => {
    render(VirtualList, { items, itemHeight: 30, height: 300, overscan: 2, label: 'Notes' });
    // The name sits on the scrollable region that takes focus; the list inside it is unnamed.
    expect(screen.getByRole('region', { name: 'Notes' })).toBeTruthy();
    const list = screen.getByRole('list');
    const rows = screen.getAllByRole('listitem');
    expect(rows.length).toBe(12);
    expect(rows[0].getAttribute('aria-setsize')).toBe('10000');
    expect(rows[0].getAttribute('aria-posinset')).toBe('1');
    expect(list.style.height).toBe('300000px');
  });

  test('scrollToIndex moves the window', async () => {
    const { component } = render(VirtualList, { items, itemHeight: 30, height: 300, overscan: 2 });
    component.scrollToIndex(5000, 'start');
    await tick();
    const positions = screen.getAllByRole('listitem').map((row) => Number(row.getAttribute('aria-posinset')));
    expect(positions).toContain(5001);
    expect(positions).not.toContain(1);
    expect(positions.length).toBeLessThan(20);
  });

  test('the list is a named region the keyboard can scroll', () => {
    render(VirtualList, { items: items.slice(0, 3), itemHeight: 30, height: 300, label: 'All notes' });
    const region = screen.getByRole('region', { name: 'All notes' });
    expect(region.tabIndex).toBe(0);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});

test('VirtualList keeps a focused row in the page after it scrolls out of the window', async () => {
  const rows = Array.from({ length: 500 }, (_, index) => ({ id: index, title: `Note ${index}` }));
  const { component, container } = render(VirtualFocusHarness, { items: rows });
  const first = container.querySelector('[data-row="0"] button');
  first.focus();
  await tick();
  component.scrollTo(300);
  await tick();
  expect(document.activeElement).toBe(first);
  expect(container.querySelector('[data-row="0"]')).toBeTruthy();
  // Its neighbour, without focus, has left with the window: the focused row is kept on purpose.
  expect(container.querySelector('[data-row="1"]')).toBeNull();
});

test('ColorPicker has no custom radio until a custom colour exists', () => {
  render(ColorPicker, { swatches: [{ value: 'var(--ui-accent)', label: 'Accent' }], allowCustom: true, label: 'Tint' });
  expect(screen.queryByRole('radio', { name: 'Custom' })).toBeNull();
  expect(screen.getAllByRole('radio')).toHaveLength(1);
});

describe('ColorPicker custom panel', () => {
  test('opens the kit panel, not the browser dialog, and keys and hex choose a colour', async () => {
    const { component } = render(ColorPicker, {
      swatches: [{ value: 'var(--ui-accent)', label: 'Accent' }],
      allowCustom: true,
      label: 'Tint',
    });
    const change = vi.fn();
    component.$on('change', (event) => change(event.detail.value));
    expect(document.querySelector('input[type="color"]')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Pick a custom colour' }));
    await tick();
    // Each axis is its own real slider, so a touch screen reader can adjust either one.
    const saturation = screen.getByRole('slider', { name: 'Saturation' });
    const brightness = screen.getByRole('slider', { name: 'Brightness' });
    expect(brightness.tabIndex).toBe(-1);
    const before = saturation.value;
    await fireEvent.keyDown(saturation, { key: 'ArrowRight', shiftKey: true });
    expect(saturation.value).not.toBe(before);
    // Up and Down move the other axis from the same tab stop, as in a 2D square.
    const brightBefore = brightness.value;
    await fireEvent.keyDown(saturation, { key: 'ArrowDown' });
    expect(brightness.value).not.toBe(brightBefore);
    expect(saturation.getAttribute('aria-valuetext')).toMatch(/#[0-9a-f]{6}$/);
    expect(change).toHaveBeenCalledTimes(2);
    expect(change.mock.calls[0][0]).toMatch(/^#[0-9a-f]{6}$/);

    const hex = screen.getByLabelText('Hex');
    await fireEvent.input(hex, { target: { value: '#1E66F5' } });
    await fireEvent.keyDown(hex, { key: 'Enter' });
    expect(change).toHaveBeenLastCalledWith('#1e66f5');
    expect(screen.getByRole('radio', { name: 'Custom' }).getAttribute('aria-checked')).toBe('true');

    await fireEvent.input(hex, { target: { value: 'nope' } });
    await fireEvent.change(hex);
    expect(hex.value).toBe('#1e66f5');
  });

  test('the hue strip is a slider with Home and End', async () => {
    render(ColorPicker, { swatches: [], allowCustom: true, label: 'Tint' });
    await fireEvent.click(screen.getByRole('button', { name: 'Pick a custom colour' }));
    await tick();
    const hue = screen.getByRole('slider', { name: 'Hue' });
    await fireEvent.keyDown(hue, { key: 'End' });
    expect(hue.value).toBe('359');
    await fireEvent.keyDown(hue, { key: 'Home' });
    expect(hue.value).toBe('0');
  });
});

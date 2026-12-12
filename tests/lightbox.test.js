import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import Lightbox from '../src/components/Lightbox.svelte';
import AttachmentCard, { fileKind, formatFileSize, splitName } from '../src/components/AttachmentCard.svelte';

afterEach(() => cleanup());

const pictures = [
  { src: '/a.jpg', alt: 'A garden bed', caption: 'Spring planting' },
  { src: '/b.jpg', alt: 'A greenhouse' },
  { src: '/c.jpg', alt: 'Seed trays' },
];

// Transitions finish on the next microtask in tests/setup.js; a few turns let the outro remove the node.
async function settle() {
  for (let i = 0; i < 4; i += 1) await tick();
}

const stage = () => document.querySelector('[data-zoom]');

// jsdom has no PointerEvent, so a mouse event carries the coordinates and the pointer fields are added to it.
function pointer(target, type, { id = 1, x = 0, y = 0, kind = 'touch' } = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: kind } });
  return fireEvent(target, event);
}

describe('Lightbox', () => {
  test('opens as a named modal dialog, closes, and gives focus back', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { component } = render(Lightbox, { items: pictures, label: 'Garden' });
    const close = vi.fn();
    component.$on('close', close);
    component.$set({ open: true });
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Garden' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.parentElement).toBe(document.body);
    expect(document.activeElement).toBe(dialog);
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('img', { name: 'A garden bed' })).toBeTruthy();
    expect(screen.getByText('Spring planting')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(close).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
    opener.remove();
  });

  test('Escape closes it', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    await fireEvent.keyDown(window, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('the arrows move between pictures and stop at the ends without loop', async () => {
    const { component } = render(Lightbox, { items: pictures, open: true });
    const change = vi.fn();
    component.$on('change', change);
    await settle();
    await fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('img', { name: 'A greenhouse' })).toBeTruthy();
    expect(change.mock.calls[0][0].detail).toBe(1);
    await fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('img', { name: 'A garden bed' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous picture' }).getAttribute('aria-disabled')).toBe('true');
  });

  test('with loop, previous from the first picture goes to the last', async () => {
    render(Lightbox, { items: pictures, open: true, loop: true });
    await settle();
    await fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('img', { name: 'Seed trays' })).toBeTruthy();
  });

  test('a live region announces the position and the alt text', async () => {
    render(Lightbox, { items: pictures, open: true, index: 1 });
    await settle();
    const live = document.querySelector('[aria-live="polite"]');
    expect(live.textContent.trim()).toBe('2 of 3, A greenhouse');
    await fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(live.textContent.trim()).toBe('3 of 3, Seed trays');
  });

  test('counterText words the position', async () => {
    render(Lightbox, { items: pictures, open: true, counterText: (n, total) => `${n}/${total}` });
    await settle();
    expect(document.querySelector('[aria-live="polite"]').textContent.trim()).toBe('1/3, A garden bed');
  });

  test('thumbnails are named by their alt text and mark the current picture', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    const list = screen.getByRole('list', { name: 'All pictures' });
    expect(list).toBeTruthy();
    const third = screen.getByRole('button', { name: 'Seed trays' });
    expect(screen.getByRole('button', { name: 'A garden bed' }).getAttribute('aria-current')).toBe('true');
    await fireEvent.click(third);
    expect(third.getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('button', { name: 'A garden bed' }).hasAttribute('aria-current')).toBe(false);
  });

  test('one picture has no thumbnails and no previous or next', async () => {
    render(Lightbox, { items: pictures.slice(0, 1), open: true });
    await settle();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next picture' })).toBeNull();
  });

  test('+, - and 0 change the zoom, and a new picture starts unzoomed', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    expect(stage().dataset.zoom).toBe('1.00');
    expect(screen.getByRole('button', { name: 'Zoom out' }).getAttribute('aria-disabled')).toBe('true');
    await fireEvent.keyDown(window, { key: '+' });
    expect(stage().dataset.zoom).toBe('1.50');
    await fireEvent.keyDown(window, { key: '=' });
    expect(stage().dataset.zoom).toBe('2.25');
    await fireEvent.keyDown(window, { key: '-' });
    expect(stage().dataset.zoom).toBe('1.50');
    await fireEvent.keyDown(window, { key: '0' });
    expect(stage().dataset.zoom).toBe('1.00');
    await fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(stage().dataset.zoom).toBe('1.50');
    await fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(stage().dataset.zoom).toBe('1.00');
  });

  test('zoom never passes four times', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    for (let i = 0; i < 8; i += 1) await fireEvent.keyDown(window, { key: '+' });
    expect(stage().dataset.zoom).toBe('4.00');
  });

  test('a double click toggles zoom', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    await fireEvent.dblClick(stage());
    expect(stage().dataset.zoom).toBe('2.00');
    await fireEvent.dblClick(stage());
    expect(stage().dataset.zoom).toBe('1.00');
  });

  test('a swipe moves to the next picture', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    const surface = stage();
    await pointer(surface, 'pointerdown', { x: 300, y: 200 });
    await pointer(surface, 'pointermove', { x: 180, y: 205 });
    await pointer(surface, 'pointerup', { x: 180, y: 205 });
    expect(screen.getByRole('img', { name: 'A greenhouse' })).toBeTruthy();
  });

  test('a double tap toggles zoom and two fingers pinch', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    const surface = stage();
    for (let i = 0; i < 2; i += 1) {
      await pointer(surface, 'pointerdown', { x: 100, y: 100 });
      await pointer(surface, 'pointerup', { x: 100, y: 100 });
    }
    expect(surface.dataset.zoom).toBe('2.00');
    await fireEvent.keyDown(window, { key: '0' });
    await pointer(surface, 'pointerdown', { id: 1, x: 100, y: 100 });
    await pointer(surface, 'pointerdown', { id: 2, x: 200, y: 100 });
    await pointer(surface, 'pointermove', { id: 2, x: 400, y: 100 });
    expect(surface.dataset.zoom).toBe('3.00');
    await pointer(surface, 'pointerup', { id: 2, x: 400, y: 100 });
    await pointer(surface, 'pointerup', { id: 1, x: 100, y: 100 });
    expect(surface.dataset.zoom).toBe('3.00');
  });

  test('Tab stays inside the viewer', async () => {
    render(Lightbox, { items: pictures, open: true });
    await settle();
    const buttons = screen.getByRole('dialog').querySelectorAll('button');
    const last = buttons[buttons.length - 1];
    last.focus();
    await fireEvent.keyDown(window, { key: 'Tab' });
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  test('a video item gets a player, not a picture, and zoom leaves it alone', async () => {
    const clips = [
      { src: '/a.jpg', alt: 'A garden bed' },
      { src: '/clip.mp4', alt: 'Watering the beds', kind: 'video' },
    ];
    render(Lightbox, { items: clips, open: true, index: 1 });
    await settle();
    const player = document.querySelector('video');
    expect(player).toBeTruthy();
    expect(player.getAttribute('src')).toBe('/clip.mp4');
    expect(player.controls).toBe(true);
    expect(screen.queryByRole('img', { name: 'Watering the beds' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Zoom in' }).getAttribute('aria-disabled')).toBe('true');

    await fireEvent.keyDown(window, { key: '+' });
    expect(stage().dataset.zoom).toBe('1.00');
    // The arrows inside the player drive the player, not the viewer.
    await fireEvent.keyDown(player, { key: 'ArrowLeft' });
    expect(stage()).toBeTruthy();
    expect(document.querySelector('video')).toBe(player);
  });

  test('a video thumbnail is drawn without controls when there is no poster', async () => {
    render(Lightbox, {
      items: [
        { src: '/clip.mp4', alt: 'Watering the beds', kind: 'video' },
        { src: '/b.jpg', alt: 'A greenhouse' },
      ],
      open: true,
    });
    await settle();
    const thumbs = [...document.querySelectorAll('button')].filter((b) => b.querySelector('video'));
    expect(thumbs.length).toBe(1);
    expect(thumbs[0].querySelector('video').controls).toBe(false);
  });
});

describe('AttachmentCard', () => {
  test('a name splits so the extension survives the shortening', () => {
    expect(splitName('very-long-name-of-a-report.pdf')).toEqual({ stem: 'very-long-name-of-a-report', ext: '.pdf' });
    expect(splitName('backup.tar.gz')).toEqual({ stem: 'backup', ext: '.tar.gz' });
    expect(splitName('.env')).toEqual({ stem: '.env', ext: '' });
    expect(splitName('README')).toEqual({ stem: 'README', ext: '' });
  });

  test('the card shortens the stem only and keeps the full name as title and accessible name', () => {
    const name = 'kitchen-garden-planting-plan-spring-final.pdf';
    render(AttachmentCard, { name, size: 2048, type: 'application/pdf' });
    const body = screen.getByRole('button', { name: new RegExp(`^${name.replace(/\./g, '\\.')}`) });
    expect(body.getAttribute('title')).toBe(name);
    const stem = body.querySelector('[data-part="stem"]');
    const ext = body.querySelector('[data-part="ext"]');
    expect(stem.className).toContain('truncate');
    expect(ext.className).not.toContain('truncate');
    expect(ext.textContent).toBe('.pdf');
    expect(stem.contains(ext)).toBe(false);
  });

  test('sizes are formatted per locale in 1024 steps', () => {
    expect(formatFileSize(512, 'en')).toBe('512 bytes');
    expect(formatFileSize(2048, 'en')).toBe('2 kB');
    expect(formatFileSize(1572864, 'en')).toBe('1.5 MB');
    expect(formatFileSize(1572864, 'de')).toBe('1,5 MB');
    expect(formatFileSize(Number.NaN)).toBe('');
  });

  test('the kind comes from the MIME type, then the extension', () => {
    expect(fileKind('image/png')).toBe('image');
    expect(fileKind('application/zip')).toBe('archive');
    expect(fileKind('application/pdf')).toBe('pdf');
    expect(fileKind('', 'notes.md')).toBe('text');
    expect(fileKind('', 'clip.mov')).toBe('video');
    expect(fileKind('application/octet-stream', 'thing.bin')).toBe('other');
  });

  test('the body dispatches open and the remove button dispatches remove', async () => {
    const { component } = render(AttachmentCard, { name: 'plan.pdf', size: 10, removable: true });
    const open = vi.fn();
    const remove = vi.fn();
    component.$on('open', open);
    component.$on('remove', remove);
    await fireEvent.click(screen.getByRole('button', { name: /^plan\.pdf/ }));
    await fireEvent.click(screen.getByRole('button', { name: 'Remove plan.pdf' }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
  });

  test('a download link appears with href and names the file', () => {
    render(AttachmentCard, { name: 'plan.pdf', href: '/files/plan.pdf' });
    const link = screen.getByRole('link', { name: 'Download plan.pdf' });
    expect(link.getAttribute('href')).toBe('/files/plan.pdf');
    expect(link.getAttribute('download')).toBe('plan.pdf');
  });

  test('an image with a preview shows the thumbnail', () => {
    render(AttachmentCard, { name: 'photo.jpg', type: 'image/jpeg', preview: '/p.jpg' });
    expect(document.querySelector('img').getAttribute('src')).toBe('/p.jpg');
    expect(document.querySelector('[data-kind]').dataset.kind).toBe('image');
  });

  test('an upload in progress shows a progress bar and hides the download', () => {
    render(AttachmentCard, { name: 'memo.m4a', size: 1000, progress: 42, href: '/memo.m4a' });
    const bar = screen.getByRole('progressbar', { name: 'Uploading memo.m4a' });
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(screen.getByText(/Uploading 42%/)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('a ready meta line replaces the formatted size', () => {
    render(AttachmentCard, { name: 'scan.heic', size: 3072000, meta: 'HEIC · 2.4 MB' });
    expect(screen.getByText('HEIC · 2.4 MB')).toBeTruthy();
    expect(screen.queryByText(/3\.1 MB|3,1 MB/)).toBeNull();
  });

  test('an error replaces the size and the progress', () => {
    render(AttachmentCard, { name: 'scan.heic', size: 1000, progress: 30, error: 'Upload failed' });
    expect(screen.getByText('Upload failed')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('button', { name: /scan\.heic.*Upload failed/ })).toBeTruthy();
    expect(document.querySelector('[data-kind]').className).toContain('border-danger');
  });
});

import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import AudioPlayer from '../src/components/AudioPlayer.svelte';
import VideoPlayer from '../src/components/VideoPlayer.svelte';
import { formatTime } from '../src/components/internal/MediaControls.svelte';
import { handleMediaKey } from '../src/media-keys.js';

afterEach(() => cleanup());

function fakeMedia(overrides = {}) {
  return {
    paused: true,
    currentTime: 30,
    duration: 100,
    volume: 0.5,
    muted: false,
    play: vi.fn(function play() {
      this.paused = false;
      return Promise.resolve();
    }),
    pause: vi.fn(function pause() {
      this.paused = true;
    }),
    ...overrides,
  };
}

const key = (k, target = document.body, extra = {}) => ({ key: k, target, preventDefault: vi.fn(), ...extra });

describe('media shortcuts', () => {
  test('the keys people know from video sites', () => {
    const media = fakeMedia();
    handleMediaKey(key('k'), media);
    expect(media.play).toHaveBeenCalled();
    handleMediaKey(key('ArrowRight'), media);
    expect(media.currentTime).toBe(35);
    handleMediaKey(key('j'), media);
    expect(media.currentTime).toBe(25);
    handleMediaKey(key('ArrowUp'), media);
    expect(media.volume).toBeCloseTo(0.6);
    handleMediaKey(key('m'), media);
    expect(media.muted).toBe(true);
    handleMediaKey(key('5'), media);
    expect(media.currentTime).toBe(50);
    handleMediaKey(key('End'), media);
    expect(media.currentTime).toBe(100);
  });

  test('a key owned by the focused control is left to it', () => {
    const media = fakeMedia();
    const range = document.createElement('input');
    range.type = 'range';
    expect(handleMediaKey(key('ArrowRight', range), media)).toBe(false);
    const button = document.createElement('button');
    expect(handleMediaKey(key(' ', button), media)).toBe(false);
    expect(handleMediaKey(key('k', document.body, { metaKey: true }), media)).toBe(false);
  });

  test('F and C go to the player', () => {
    const fullscreen = vi.fn();
    const captions = vi.fn();
    handleMediaKey(key('f'), fakeMedia(), { fullscreen, captions });
    handleMediaKey(key('c'), fakeMedia(), { fullscreen, captions });
    expect(fullscreen).toHaveBeenCalled();
    expect(captions).toHaveBeenCalled();
  });

  test('time reads as minutes and seconds, hours when needed', () => {
    expect(formatTime(75)).toBe('1:15');
    expect(formatTime(3725)).toBe('1:02:05');
    expect(formatTime(Number.NaN)).toBe('--:--');
  });
});

describe('players', () => {
  test('AudioPlayer is a named region with the kit controls, not the browser ones', () => {
    render(AudioPlayer, { src: '/a.m4a', title: 'Memo' });
    const region = screen.getByRole('region', { name: 'Memo' });
    expect(region.tabIndex).toBe(0);
    expect(region.querySelector('audio').hasAttribute('controls')).toBe(false);
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Seek' }).getAttribute('aria-valuetext')).toBe('0:00 of --:--');
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeTruthy();
  });

  test('AudioPlayer shows its error as an alert when the file fails', async () => {
    render(AudioPlayer, { src: '/gone.m4a', title: 'Gone', errorLabel: 'Cannot play' });
    await fireEvent(document.querySelector('audio'), new Event('error'));
    await tick();
    expect(screen.getByRole('alert').textContent).toContain('Cannot play');
  });

  test('VideoPlayer offers captions when it has tracks and switches them', async () => {
    render(VideoPlayer, { src: '/v.mp4', label: 'Clip', tracks: [{ src: '/v.vtt', srclang: 'en', label: 'English' }] });
    const captions = screen.getByRole('button', { name: 'Captions' });
    expect(captions.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(captions);
    expect(captions.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('track').getAttribute('srclang')).toBe('en');
  });

  test('VideoPlayer without tracks has no captions button, and a large first play', () => {
    render(VideoPlayer, { src: '/v.mp4', label: 'Clip' });
    expect(screen.queryByRole('button', { name: 'Captions' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Play' }).length).toBe(2);
  });

  test('VideoPlayer error replaces the picture with words', async () => {
    render(VideoPlayer, { src: '/gone.mp4', label: 'Clip' });
    await fireEvent(document.querySelector('video'), new Event('error'));
    await tick();
    expect(screen.getByRole('alert').textContent).toContain('cannot be played');
    expect(screen.queryByRole('slider', { name: 'Seek' })).toBeNull();
  });
});

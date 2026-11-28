import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DURATION, EASE, cubicBezier, fade, pop, reducedMotion, rise } from '../src/motion.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function mockMotion(reduce) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

afterEach(() => {
  delete window.matchMedia;
});

describe('motion', () => {
  test('the curves start at 0, end at 1 and the entrance leads', () => {
    for (const ease of Object.values(EASE)) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
    // Expo-out covers most of the way early; ease-in has barely started.
    expect(EASE.out(0.3)).toBeGreaterThan(0.7);
    expect(EASE.in(0.3)).toBeLessThan(0.2);
    expect(cubicBezier(0, 0, 1, 1)(0.5)).toBeCloseTo(0.5, 3);
  });

  test('an exit is quicker than an entrance', () => {
    mockMotion(false);
    const node = document.createElement('div');
    const enter = pop(node, {}, { direction: 'in' });
    const exit = pop(node, {}, { direction: 'out' });
    expect(exit.duration).toBe(DURATION.exit);
    expect(enter.duration).toBe(DURATION.enter);
    expect(exit.duration).toBeLessThan(enter.duration);
    expect(enter.css(0, 1)).toContain('opacity: 0');
    expect(enter.css(1, 0)).toContain('scale: 1');
    expect(rise(node, {}, { direction: 'in' }).duration).toBe(DURATION.base);
  });

  // Svelte 4 asks a `transition:` once with 'both' and reuses a deferred answer,
  // so components use in:/out: and 'both' reads as an entrance.
  test('both reads as an entrance and out gets the exit', () => {
    mockMotion(false);
    const node = document.createElement('div');
    for (const helper of [pop, rise, fade]) {
      expect(helper(node, {}, { direction: 'both' }).duration).toBeGreaterThan(DURATION.exit);
      expect(helper(node, {}, { direction: 'out' }).duration).toBe(DURATION.exit);
    }
  });

  test('no component uses transition: with the shared motion', () => {
    const dirs = [path.join(root, 'src', 'components'), path.join(root, 'src', 'components', 'internal')];
    const offenders = [];
    for (const dir of dirs) {
      for (const name of fs.readdirSync(dir).filter((file) => file.endsWith('.svelte'))) {
        const source = fs.readFileSync(path.join(dir, name), 'utf-8');
        if (/transition:(pop|rise|fade|sheet|collapse)\b/.test(source)) offenders.push(name);
      }
    }
    expect(offenders).toEqual([]);
  });

  test('a person who prefers reduced motion gets no travel', () => {
    mockMotion(true);
    expect(reducedMotion()).toBe(true);
    const node = document.createElement('div');
    expect(pop(node).duration).toBe(0);
    expect(rise(node).duration).toBe(0);
    expect(fade(node).duration).toBe(0);
  });

  test('the CSS durations collapse under reduced motion too', () => {
    const tokens = fs.readFileSync(path.join(root, 'src', 'styles', 'tokens.css'), 'utf-8');
    const block = tokens.slice(tokens.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const name of ['--ui-duration-fast', '--ui-duration-base', '--ui-duration-exit']) {
      expect(block).toContain(`${name}: 0ms`);
    }
  });
});

test('colour maths round-trips through HSV', async () => {
  const { hexToHsv, hsvToHex, parseHex } = await import('../src/color.js');
  for (const hex of ['#1e66f5', '#cc241d', '#000000', '#ffffff', '#8ec07c']) {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  }
  expect(parseHex('#abc')).toEqual([170, 187, 204]);
  expect(parseHex('nope')).toBeNull();
});

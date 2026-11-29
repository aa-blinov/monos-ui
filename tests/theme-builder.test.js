import { describe, expect, test } from 'vitest';
import * as kit from '../src/index.js';
import { fixAdvice } from '../gallery/theme-advice.js';
import { themes, modes, themeNames } from '../src/themes.js';
import {
  THEME_VAR,
  checkTheme,
  contrast,
  fixTheme,
  readableStatus,
  renderThemesCss,
  themeCss,
  themeRules,
} from '../src/theme-css.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

// A mid-tone page under light cards: the page alone points the wrong way. The
// old fix sent the inks to white and made each of these fail more checks.
const DISAGREEING_PAGES = ['#6997d6', '#8a9bb0', '#7aa2c8', '#4a7fc0'];
const withPage = (bg) => {
  const theme = clone(themes.github);
  theme.light.bg = bg;
  return theme;
};

// A small seeded generator, so the property test is the same on every run.
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('checkTheme', () => {
  test('every built-in theme passes every rule', () => {
    for (const name of themeNames) {
      const report = checkTheme(themes[name]);
      expect(report.failures, name).toBe(0);
      expect(report.pass).toBe(true);
      expect(report.results).toHaveLength(themeRules(themes[name].light).length * 2);
    }
  });

  test('a faint ink is reported with its pair, ratio and requirement', () => {
    const theme = clone(themes.github);
    theme.light.inkFaint = '#b0b8c0';
    const report = checkTheme(theme);
    expect(report.pass).toBe(false);
    const failure = report.results.find((result) => !result.pass && result.label === 'inkFaint on the page');
    expect(failure).toMatchObject({ mode: 'light', rule: 'text', fg: '#b0b8c0', bg: '#ffffff', required: 4.5 });
    expect(failure.ratio).toBeLessThan(4.5);
    // Only the light mode is wrong.
    expect(report.results.filter((result) => result.mode === 'dark').every((result) => result.pass)).toBe(true);
  });

  test('two equal signals fail the distinct rule', () => {
    const theme = clone(themes.nord);
    theme.dark.info = theme.dark.accent;
    const report = checkTheme(theme);
    expect(
      report.results.find((result) => result.label === 'accent differs from info' && result.mode === 'dark').pass,
    ).toBe(false);
  });

  test('a colour that is not #rrggbb is named and measured no further', () => {
    const theme = clone(themes.gruvbox);
    theme.light.accent = 'tomato';
    delete theme.dark.line;
    const report = checkTheme(theme);
    expect(report.pass).toBe(false);
    expect(report.invalid).toEqual(['light.accent', 'dark.line']);
    expect(report.results.every((result) => result.rule === 'format')).toBe(true);
    expect(checkTheme(null).invalid).toHaveLength(26);
  });
});

describe('readableStatus', () => {
  // The page's way (toward white on a mid-blue page) gave pure white words that
  // vanished on the white card, and themeCss wrote them without a word.
  test('takes the other direction when the page direction cannot clear the cards', () => {
    for (const bg of DISAGREEING_PAGES) {
      const p = withPage(bg).light;
      for (const role of ['accent', 'danger', 'warning', 'success', 'info']) {
        const word = readableStatus(p[role], p);
        const lowest = Math.min(...[p.bg, p.surface, p.surface2].map((surface) => contrast(word, surface)));
        expect(lowest, `${bg} ${role}`).toBeGreaterThanOrEqual(4.5);
        expect(themeCss('brand', withPage(bg))).toContain(word);
      }
    }
  });

  test('keeps the best worst ratio when no shade clears every surface', () => {
    // A black page under grey cards: no colour reads on both at 4.5:1. The page's
    // way ends at pure white, 2.6:1 on the card; a darker blue does better on both.
    const p = { ...themes.github.light, bg: '#000000', surface: '#a0a0a0', surface2: '#a0a0a0' };
    const word = readableStatus(p.accent, p);
    const lowest = (color) => Math.min(contrast(color, '#000000'), contrast(color, '#a0a0a0'));
    expect(lowest(word)).toBeLessThan(4.5);
    expect(lowest(word)).toBeGreaterThan(lowest('#ffffff'));
    expect(lowest(word)).toBeGreaterThan(lowest('#000000'));
  });
});

describe('themeCss', () => {
  test('writes the same blocks build-themes writes for a built-in theme', () => {
    const css = renderThemesCss(themes, modes);
    for (const name of themeNames) {
      const own = themeCss(name, themes[name]);
      const [light, dark, system, query] = own.split('\n\n').map((part) => part.trim());
      expect(css).toContain(light);
      expect(css).toContain(dark);
      expect(css).toContain(system);
      expect(query.startsWith('@media (prefers-color-scheme: dark) {')).toBe(true);
      expect(css).toContain(query.split('\n').slice(1, -1).join('\n'));
    }
  });

  test('holds the derived status words', () => {
    const theme = clone(themes.github);
    theme.name = 'brand';
    const css = themeCss('brand', theme);
    expect(css).toContain('[data-theme="brand"][data-mode="light"] {');
    expect(css).toContain('--ui-accent-text:');
    expect(css.match(/--ui-info-text:/g)).toHaveLength(4);
  });

  // The name and the colours land in a stylesheet: anything that could close a
  // block or a string is refused rather than escaped.
  test('refuses a name or a colour that could break out of the stylesheet', () => {
    expect(() => themeCss('brand"] { } body { color: red } [x="', themes.github)).toThrow(TypeError);
    expect(() => themeCss('Brand', themes.github)).toThrow(TypeError);
    expect(() => themeCss('', themes.github)).toThrow(TypeError);
    const theme = clone(themes.github);
    theme.dark.bg = '#000; } body { display: none } x {';
    expect(() => themeCss('brand', theme)).toThrow(/dark\.bg/);
  });
});

describe('fixTheme', () => {
  test('moves a failing ink ramp until the theme passes, keeping the hue', () => {
    const theme = clone(themes.dracula);
    theme.dark.inkSoft = '#565a6e';
    theme.dark.inkFaint = '#4a4d5e';
    theme.light.ink = '#9aa0aa';
    expect(checkTheme(theme).pass).toBe(false);
    const fixed = fixTheme(theme);
    expect(checkTheme(fixed).pass).toBe(true);
    // Lighter on a dark page, darker on a light one.
    const lum = (hex) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    expect(lum(fixed.dark.inkSoft)).toBeGreaterThan(lum(theme.dark.inkSoft));
    expect(lum(fixed.light.ink)).toBeLessThan(lum(theme.light.ink));
    // The input is not changed.
    expect(theme.dark.inkSoft).toBe('#565a6e');
  });

  test('chooses each colour its own direction when the page and the cards disagree', () => {
    for (const bg of DISAGREEING_PAGES) {
      const theme = withPage(bg);
      const before = checkTheme(theme).failures;
      const fixed = fixTheme(theme);
      expect(checkTheme(fixed).failures, bg).toBeLessThanOrEqual(before);
      // Not white on a white card: the soft ink still reads there.
      expect(contrast(fixed.light.inkSoft, fixed.light.surface), bg).toBeGreaterThanOrEqual(4.5);
      expect(checkTheme(fixed).pass, bg).toBe(true);
    }
  });

  test('never leaves a theme failing more checks than before', () => {
    const next = random(20261129);
    const roles = Object.keys(THEME_VAR);
    const hex = () =>
      `#${Math.floor(next() * 0xffffff)
        .toString(16)
        .padStart(6, '0')}`;
    const worse = [];
    // 600 altered palettes: the old page-direction fix made about one in twelve worse.
    for (let run = 0; run < 600; run += 1) {
      const theme = clone(themes[themeNames[Math.floor(next() * themeNames.length)]]);
      const changes = 1 + Math.floor(next() * 3);
      for (let i = 0; i < changes; i += 1) {
        const mode = next() < 0.5 ? 'light' : 'dark';
        theme[mode][roles[Math.floor(next() * roles.length)]] = hex();
      }
      const before = checkTheme(theme).failures;
      const after = checkTheme(fixTheme(theme)).failures;
      if (after > before) worse.push(`${JSON.stringify(theme)}: ${before} -> ${after}`);
    }
    expect(worse).toEqual([]);
  }, 60000);

  test('leaves a passing theme exactly as it was', () => {
    for (const name of themeNames) expect(fixTheme(themes[name])).toEqual(themes[name]);
  });

  test('refuses a theme with a colour that is not #rrggbb', () => {
    const theme = clone(themes.github);
    theme.light.ink = 'black';
    expect(() => fixTheme(theme)).toThrow(/light\.ink/);
  });
});

describe("the theme builder's advice", () => {
  const advise = (theme) => fixAdvice(checkTheme(theme), checkTheme(fixTheme(theme)).failures);

  // The ink wording used to show for any failure the fix could not reduce, even
  // when only a signal was wrong, which sent people to the surfaces for nothing.
  test('points at the signals when only signal rules fail', () => {
    const theme = clone(themes.github);
    theme.light.info = theme.light.accent;
    const advice = advise(theme);
    expect(advice).toMatch(/signal/);
    expect(advice).toMatch(/two signals share a colour/);
    expect(advice).not.toMatch(/no shade of the inks/);
  });

  test('points at the surfaces when an ink rule fails and no fix helps', () => {
    const theme = clone(themes.github);
    theme.light.bg = '#000000';
    expect(advise(theme)).toMatch(/no shade of the inks/);
  });

  test('says what the fix would leave when it helps', () => {
    expect(advise(withPage('#6997d6'))).toBe('Fix contrast would leave 0 failing checks instead of 5.');
  });
});

test('the helpers are part of the public surface', () => {
  expect(kit.checkTheme).toBe(checkTheme);
  expect(kit.themeCss).toBe(themeCss);
  expect(kit.fixTheme).toBe(fixTheme);
});

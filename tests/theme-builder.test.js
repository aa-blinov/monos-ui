import { describe, expect, test } from 'vitest';
import * as kit from '../src/index.js';
import { themes, modes, themeNames } from '../src/themes.js';
import { checkTheme, fixTheme, renderThemesCss, themeCss, themeRules } from '../src/theme-css.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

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

  test('leaves a passing theme exactly as it was', () => {
    for (const name of themeNames) expect(fixTheme(themes[name])).toEqual(themes[name]);
  });

  test('refuses a theme with a colour that is not #rrggbb', () => {
    const theme = clone(themes.github);
    theme.light.ink = 'black';
    expect(() => fixTheme(theme)).toThrow(/light\.ink/);
  });
});

test('the helpers are part of the public surface', () => {
  expect(kit.checkTheme).toBe(checkTheme);
  expect(kit.themeCss).toBe(themeCss);
  expect(kit.fixTheme).toBe(fixTheme);
});

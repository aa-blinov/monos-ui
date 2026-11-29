import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { themes, modes, themeNames } from '../src/themes.js';
import { THEME_VAR, readableStatus, renderThemesCss, themeRules } from '../src/theme-css.js';

const here = path.dirname(fileURLToPath(import.meta.url));

// An independent WCAG contrast, so the shared rules are checked against the
// formula rather than against themselves.
function rgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((value) => {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// The rules live in src/theme-css.js, shared with `checkTheme`, so a host's
// palette is held to exactly these. Each test reads one rule for every theme.
function offenders(rule) {
  const out = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      for (const check of themeRules(themes[name][mode]).filter((item) => item.rule === rule)) {
        if (!check.pass) out.push(`${name}.${mode}: ${check.label} ${check.ratio ?? ''}`.trim());
      }
    }
  }
  return out;
}

test('the committed themes.css matches the palette', () => {
  const css = fs.readFileSync(path.join(here, '..', 'src', 'styles', 'themes.css'), 'utf-8');
  assert.equal(css, renderThemesCss(themes, modes));
});

test('every theme and mode carries the whole contract', () => {
  assert.deepEqual(themeNames, ['gruvbox', 'github', 'dracula', 'nord', 'solarized', 'catppuccin']);
  for (const name of themeNames) {
    for (const mode of modes) {
      const palette = themes[name][mode];
      for (const key of Object.keys(THEME_VAR)) {
        assert.match(palette[key], /^#[0-9a-f]{6}$/i, `${name}.${mode}.${key}`);
      }
    }
  }
});

test('the default is Gruvbox light', () => {
  assert.equal(themes.gruvbox.light.ink, '#3c3836');
  assert.equal(themes.gruvbox.light.bg, '#fbf1c7');
});

// A rule quietly dropped from the shared list would let every theme pass it, so
// the list's shape is pinned here, and its ratios are checked against the formula.
test('the shared rules cover every pair at its required ratio', () => {
  const checks = themeRules(themes.gruvbox.light);
  const count = (rule) => checks.filter((check) => check.rule === rule).length;
  assert.deepEqual(
    { text: 6, status: 15, control: 2, pressed: 1, icon: 3, button: 2, chart: 12, distinct: 10 },
    {
      text: count('text'),
      status: count('status'),
      control: count('control'),
      pressed: count('pressed'),
      icon: count('icon'),
      button: count('button'),
      chart: count('chart'),
      distinct: count('distinct'),
    },
  );
  const required = { text: 4.5, status: 4.5, control: 3, pressed: 4.5, icon: 3, button: 4.5, chart: 3 };
  for (const check of checks.filter((item) => item.rule !== 'distinct')) {
    assert.equal(check.required, required[check.rule], check.label);
    assert.ok(Math.abs(check.ratio - contrast(check.fg, check.bg)) < 0.01, check.label);
  }
  const p = themes.gruvbox.light;
  const words = checks.filter((check) => check.rule === 'status').map((check) => check.fg);
  assert.ok(words.includes(readableStatus(p.danger, p)));
});

test('readable text clears AA on the page and on a card', () => {
  assert.deepEqual(offenders('text'), []);
});

test('status words clear AA on the page, on a card and on a pressed row', () => {
  assert.deepEqual(offenders('status'), []);
});

// --ui-line-control in tokens.css: ink-soft at 78% over the surface below.
test('the edge of a control clears 3:1 on the page and on a card', () => {
  assert.deepEqual(offenders('control'), []);
});

// A pressed toggle, a selected tree row and a date range all put ink on surface-2.
test('ink clears AA on the pressed surface', () => {
  assert.deepEqual(offenders('pressed'), []);
});

// An icon that is the only sign of a control or its state needs 3:1 (WCAG 1.4.11);
// the kit draws those with ink-soft, so ink-soft has to clear it on every surface.
test('ink-soft clears 3:1 for meaningful icons on every surface', () => {
  assert.deepEqual(offenders('icon'), []);
});

// A filled button writes the page colour on ink (primary) or on the danger word (danger).
test('text on a filled button clears AA', () => {
  assert.deepEqual(offenders('button'), []);
});

// The chart series are lines and bars, which need 3:1 on the page and on a card.
test('the chart series clear 3:1 on the page and on a card', () => {
  assert.deepEqual(offenders('chart'), []);
});

// Information is its own signal: a Notice or a toast marked info must not look like the accent.
test('the status signals are distinct from one another in every theme', () => {
  assert.deepEqual(offenders('distinct'), []);
});

test('the system mode follows the operating system in every theme', () => {
  const css = renderThemesCss(themes, modes);
  const media = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
  for (const name of themeNames) {
    assert.ok(css.includes(`[data-theme="${name}"][data-mode="system"] {`), `${name} light system block`);
    assert.ok(media.includes(`[data-theme="${name}"][data-mode="system"] {`), `${name} dark system block`);
    assert.ok(media.includes(`--ui-bg: ${themes[name].dark.bg};`), `${name} dark palette under the query`);
  }
});

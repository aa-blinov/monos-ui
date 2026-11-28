import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { themes, modes, themeNames } from '../src/themes.js';
import { THEME_VAR, renderThemesCss, readableStatus } from '../src/theme-css.js';

const here = path.dirname(fileURLToPath(import.meta.url));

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

test('readable text clears AA on the page and on a card', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      for (const surface of [p.bg, p.surface]) {
        for (const key of ['ink', 'inkSoft', 'inkFaint']) {
          const ratio = contrast(p[key], surface);
          if (ratio < 4.5) offenders.push(`${name}.${mode}.${key} on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('status words clear AA on the page, on a card and on a pressed row', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      for (const role of ['accent', 'danger', 'warning', 'success', 'info']) {
        const color = readableStatus(p[role], p);
        for (const surface of [p.bg, p.surface, p.surface2]) {
          const ratio = contrast(color, surface);
          if (ratio < 4.5) offenders.push(`${name}.${mode}.${role} on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, []);
});

// Mirrors --ui-line-control in tokens.css: ink-soft at 78% over the surface below.
function over(fg, weight, bg) {
  const a = rgb(fg);
  const b = rgb(bg);
  return `#${a
    .map((value, index) =>
      Math.round(value * weight + b[index] * (1 - weight))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

test('the edge of a control clears 3:1 on the page and on a card', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      for (const surface of [p.bg, p.surface]) {
        const ratio = contrast(over(p.inkSoft, 0.78, surface), surface);
        if (ratio < 3) offenders.push(`${name}.${mode} on ${surface}: ${ratio.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

// A pressed toggle, a selected tree row and a date range all put ink on surface-2.
test('ink clears AA on the pressed surface', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      const ratio = contrast(p.ink, p.surface2);
      if (ratio < 4.5) offenders.push(`${name}.${mode}: ${ratio.toFixed(2)}`);
    }
  }
  assert.deepEqual(offenders, []);
});

// An icon that is the only sign of a control or its state needs 3:1 (WCAG 1.4.11);
// the kit draws those with ink-soft, so ink-soft has to clear it on every surface.
test('ink-soft clears 3:1 for meaningful icons on every surface', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      for (const surface of [p.bg, p.surface, p.surface2]) {
        const ratio = contrast(p.inkSoft, surface);
        if (ratio < 3) offenders.push(`${name}.${mode} on ${surface}: ${ratio.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

// A filled button writes the page colour on ink (primary) or on the danger word (danger).
test('text on a filled button clears AA', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      for (const [role, fill] of [
        ['primary', p.ink],
        ['danger', readableStatus(p.danger, p)],
      ]) {
        const ratio = contrast(p.bg, fill);
        if (ratio < 4.5) offenders.push(`${name}.${mode}.${role}: ${ratio.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

// Information is its own signal: a Notice or a toast marked info must not look like the accent.
test('the status signals are distinct from one another in every theme', () => {
  const offenders = [];
  for (const name of themeNames) {
    for (const mode of modes) {
      const p = themes[name][mode];
      const roles = ['accent', 'info', 'success', 'warning', 'danger'];
      for (let i = 0; i < roles.length; i += 1) {
        for (let j = i + 1; j < roles.length; j += 1) {
          if (p[roles[i]].toLowerCase() === p[roles[j]].toLowerCase())
            offenders.push(`${name}.${mode}: ${roles[i]} = ${roles[j]}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, []);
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

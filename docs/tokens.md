# Tokens

Three layers. A component reads semantic roles; a theme sets them; the geometry is shared.

```
src/styles/tokens.css     geometry, type, motion, z
src/styles/themes.css     semantic colours per [data-theme][data-mode]
src/tailwind-preset.js    the same names as Tailwind utilities
```

## Semantic colours

Every theme/mode pair sets all of them. Components never name a palette colour.

| Token               | Tailwind              | Role                                                  |
| ------------------- | --------------------- | ----------------------------------------------------- |
| `--ui-bg`           | `bg-canvas`           | the page                                              |
| `--ui-surface`      | `bg-surface`          | a card, a panel, a hovered row                        |
| `--ui-surface-2`    | `bg-surface-2`        | a deeper layer: track, pressed state                  |
| `--ui-ink`          | `text-ink`            | readable text                                         |
| `--ui-ink-soft`     | `text-ink-soft`       | supporting text                                       |
| `--ui-ink-faint`    | `text-ink-faint`      | metadata, hints                                       |
| `--ui-ink-muted`    | `text-ink-muted`      | decoration, disabled, placeholders; not a sentence    |
| `--ui-line`         | `border-line`         | every hairline                                        |
| `--ui-line-strong`  | `border-line-strong`  | hover and focus borders (derived)                     |
| `--ui-line-control` | `border-line-control` | the edge of a control, 3:1 in every theme (derived)   |
| `--ui-accent`       | `bg-accent`           | selection, dots and fills                             |
| `--ui-danger`       | `bg-danger`           | destructive fills and dots                            |
| `--ui-warning`      | `bg-warning`          | attention dots and fills                              |
| `--ui-success`      | `bg-success`          | done dots and fills                                   |
| `--ui-info`         | `bg-info`             | information dots and fills                            |
| `--ui-accent-text`  | `text-accent-text`    | the accent as a word, AA on bg, surface and surface-2 |
| `--ui-danger-text`  | `text-danger-text`    | the destructive word, AA on bg, surface and surface-2 |
| `--ui-warning-text` | `text-warning-text`   | the attention word, AA on bg and surface              |
| `--ui-success-text` | `text-success-text`   | the done word, AA on bg and surface                   |
| `--ui-info-text`    | `text-info-text`      | the information word, AA on bg, surface and surface-2 |
| `--ui-chart-1`…`6`  | `bg-chart-1`…`6`      | chart series in order (derived)                       |
| `--ui-focus`        | —                     | 2px focus line (derived)                              |
| `--ui-selection`    | —                     | text selection (derived)                              |

Derived tokens are `color-mix()` over `--ui-ink` / `--ui-ink-soft` / `--ui-accent`; a theme does not set them. The `*-text` status roles are generated from the signal by darkening it on a light theme (or lightening it on a dark one) until the word clears AA on `--ui-bg`, `--ui-surface` and `--ui-surface-2`; the hue stays.

The six chart tokens name the series colours in order: the readable accent, warning, success, info and danger, then `--ui-ink-soft`. Each clears 4.5:1 on the page and on a card, past the 3:1 a line or a bar needs (WCAG 1.4.11). A seventh series repeats the first colour; a line chart also gives each series its own marker shape.

## Typography

| Token                  | Value            | Tailwind          | Role               |
| ---------------------- | ---------------- | ----------------- | ------------------ |
| `--ui-font`            | Medeo Mono stack | `font-ui`         | the interface face |
| `--ui-text-whisper`    | 0.6875rem (11px) | `text-whisper`    | metadata           |
| `--ui-text-whisper-lg` | 0.75rem (12px)   | `text-whisper-lg` | metadata labels    |

The rest of the scale is Tailwind: `text-xs` (12), `text-sm` (14), `text-lg` (18), `text-xl` (20), `text-2xl` (24), `text-3xl` (30).

### Display

For a marketing heading only, such as a hero, a section title on a landing page or a call to action. Body type stays on the scale above.

| Token                  | Size               | Tailwind          | Leading, tracking |
| ---------------------- | ------------------ | ----------------- | ----------------- |
| `--ui-text-display-sm` | 1.75rem to 2.5rem  | `text-display-sm` | 1.15, -0.015em    |
| `--ui-text-display-md` | 2.125rem to 3.5rem | `text-display-md` | 1.1, -0.02em      |
| `--ui-text-display-lg` | 2.5rem to 4.5rem   | `text-display-lg` | 1.04, -0.025em    |

Each step is a `clamp()` that grows with the window between a rem floor and a rem ceiling, so a phone gets a heading that fits and a person who zooms still scales it. Large type sets tighter than body: less leading and a little negative tracking. The gallery's Landing blocks section shows them in place.

## Geometry

| Token                    | Value |
| ------------------------ | ----- |
| `--ui-radius`            | 6px   |
| `--ui-space-hair`        | 2px   |
| `--ui-space-tight`       | 4px   |
| `--ui-space-field`       | 6px   |
| `--ui-space-snug`        | 8px   |
| `--ui-space-input`       | 10px  |
| `--ui-space-base`        | 12px  |
| `--ui-space-comfortable` | 16px  |
| `--ui-space-roomy`       | 24px  |
| `--ui-space-section`     | 32px  |

## Controls and icons

| Token                | Value | Tailwind      | Role                |
| -------------------- | ----- | ------------- | ------------------- |
| `--ui-control-xs`    | 24px  | —             | inline icon button  |
| `--ui-control-sm`    | 28px  | —             | dense rows          |
| `--ui-control-md`    | 32px  | —             | toolbars            |
| `--ui-control-lg`    | 36px  | —             | default controls    |
| `--ui-control-xl`    | 40px  | —             | header bars, search |
| `--ui-control-touch` | 44px  | `min-h-touch` | touch rows          |
| `--ui-icon-xs`       | 12px  | —             | inside text         |
| `--ui-icon-sm`       | 14px  | —             | dense rows          |
| `--ui-icon-md`       | 16px  | —             | default icon        |
| `--ui-icon-lg`       | 20px  | —             | page actions        |
| `--ui-icon-xl`       | 24px  | —             | rare, large         |

Icons use `strokeWidth="1.7"` throughout.

## Phone bars and safe areas

| Token              | Value                            | Tailwind | Role                                 |
| ------------------ | -------------------------------- | -------- | ------------------------------------ |
| `--ui-bar-height`  | 52px                             | `h-bar`  | height of a top or bottom bar        |
| `--ui-safe-top`    | `env(safe-area-inset-top, 0)`    | —        | `TopBar` pads itself with it         |
| `--ui-safe-bottom` | `env(safe-area-inset-bottom, 0)` | —        | `BottomNav`, `BottomSheet` and `Fab` |
| `--ui-safe-left`   | `env(safe-area-inset-left, 0)`   | —        | landscape notch                      |
| `--ui-safe-right`  | `env(safe-area-inset-right, 0)`  | —        | landscape notch                      |

The insets are 0 off a phone. A page needs `viewport-fit=cover` in its viewport meta tag for the browser to report them.

## Depth and motion

| Token                 | Value                               | Tailwind         |
| --------------------- | ----------------------------------- | ---------------- |
| `--ui-shadow-rest`    | 0 1px 2px rgb(0 0 0 / 0.03)         | `shadow-rest`    |
| `--ui-shadow-lift`    | 0 20px 25px -5px rgb(0 0 0 / 0.1)   | `shadow-lift`    |
| `--ui-shadow-overlay` | 0 25px 50px -12px rgb(0 0 0 / 0.25) | `shadow-overlay` |
| `--ui-duration-fast`  | 150ms                               | `duration-fast`  |
| `--ui-duration-base`  | 200ms                               | `duration-base`  |
| `--ui-duration-exit`  | 110ms                               | `duration-exit`  |
| `--ui-ease-out`       | `cubic-bezier(0.16, 1, 0.3, 1)`     | `ease-ui-out`    |
| `--ui-ease-in`        | `cubic-bezier(0.4, 0, 1, 1)`        | `ease-ui-in`     |
| `--ui-ease-in-out`    | `cubic-bezier(0.65, 0, 0.35, 1)`    | `ease-ui-in-out` |
| `--ui-scrim`          | `rgb(0 0 0 / 0.2)`                  | `bg-scrim`       |
| `--ui-z-menu`         | 40                                  | `z-menu`         |
| `--ui-z-modal`        | 50                                  | `z-modal`        |
| `--ui-z-tooltip`      | 60                                  | `z-tooltip`      |

## Themes

| `data-theme` | Name              |
| ------------ | ----------------- |
| `gruvbox`    | Gruvbox (default) |
| `github`     | GitHub            |
| `dracula`    | Dracula           |
| `nord`       | Nord              |
| `solarized`  | Solarized         |
| `catppuccin` | Catppuccin        |

Solarized's ink is walked slightly darker/lighter than the upstream ramp so body text clears AA on its second surface; the test records the reason.

## Your own theme

A brand can add its own theme beside the six and keep their guarantees. Write the palette in the shape of `src/themes.js`: a `light` and a `dark` object, each with the thirteen roles as `#rrggbb` (`bg`, `surface`, `surface2`, `ink`, `inkSoft`, `inkFaint`, `inkMuted`, `line`, `accent`, `danger`, `warning`, `success`, `info`).

```js
import { checkTheme, fixTheme, themeCss } from '@monos/ui';

const brand = { light: { bg: '#ffffff' /* ... */ }, dark: { bg: '#101418' /* ... */ } };

const report = checkTheme(brand);
if (!report.pass) console.table(report.results.filter((result) => !result.pass));

const css = themeCss('brand', brand); // or themeCss('brand', fixTheme(brand))
```

- `checkTheme(theme)` holds both modes to the same rules the built-in themes pass:
  - text and faint text on the page and on a card at 4.5:1;
  - the status words on the page, a card and a pressed row at 4.5:1;
  - the control edge, meaningful icons and the chart series at 3:1;
  - ink on a pressed surface and the text of filled buttons at 4.5:1;
  - five distinct status signals.

  The rules live in one list in `src/theme-css.js`, the same list the kit's own theme tests read, so the two cannot drift. The report is `{ pass, failures, invalid, results }`; each result names the mode, the rule, the two colours, the ratio and the ratio required. A colour that is not `#rrggbb` is reported in `invalid` and nothing else is measured.

- `themeCss(name, theme)` writes `[data-theme="name"]` for `light`, `dark` and `system`, the system block inside the dark-scheme media query, exactly as the build writes the built-ins, with the readable `*-text` roles derived. The name is lowercase letters, digits and hyphens; a bad name or colour throws instead of reaching a stylesheet.
- A `*-text` word is the signal walked toward black on a light page or white on a dark one until it clears 4.5:1 on the page, a card and a pressed row. That is how the built-in words were made, and it comes first so `themes.css` never changes. A brand's page can disagree with its cards (a mid-blue page under white cards), so the other direction is tried next. When no shade clears all three surfaces, the word with the best worst ratio is written, and `checkTheme` reports the failure.
- `fixTheme(theme)` moves `ink`, `inkSoft` and `inkFaint` toward black or white, keeping the hue, until each passes every rule it takes part in. Each colour takes whichever direction passes nearest to where it was. A colour that no shade can make pass is left as it was, so a fixed theme never fails more checks than the one given. It leaves the status signals alone, because their words are derived readable already. Two signals of one colour, or surfaces too far apart for any ink to clear at once, are left to the author, and `checkTheme` still reports them.

Ship the CSS after the kit's styles, set `data-theme="brand"` with `data-mode` on the root (or on a region), and the components, the derived tokens and the chart series follow. The gallery's **Your theme** section does all three steps in the browser: it starts from a built-in theme, previews your colours on real components, lists every check and copies the CSS.

## Modes

| `data-mode` | Palette                                                                |
| ----------- | ---------------------------------------------------------------------- |
| `light`     | the theme's light palette (the default)                                |
| `dark`      | the theme's dark palette                                               |
| `system`    | light, or dark while the system asks for dark (`prefers-color-scheme`) |

`system` needs no script in the host. `src/theme-css.js` writes a light block for `[data-theme="…"][data-mode="system"]` (and for `:root[data-mode="system"]:not([data-theme])`, which is Gruvbox) and repeats the dark values inside `@media (prefers-color-scheme: dark)`, so the page follows a change of the system setting while it is open. Each block also sets `color-scheme`, so native scrollbars and form parts follow the same mode. A host that offers a light, dark and automatic choice writes the choice to `data-mode` and nothing else.

## Rules

1. A component reads `var(--ui-…)` or a preset name; it never writes a hex.
2. A new colour is a role, not a shade. If a new role is needed, add it to `src/themes.js` for every theme and mode, regenerate, and update the contract test.
3. A new geometry step is added to `tokens.css` and, when useful, to the preset; no arbitrary `h-[…]` in a component.
4. Text roles are AA on `--ui-bg` and `--ui-surface`; `--ui-ink-muted` is not a text role.
5. A status **word** uses `text-*-text`; a **dot, fill or border** uses the signal (`bg-*`). They are not interchangeable.

## Control scale

One height for every control at a size, so a select and a segmented control on
the same row line up:

| size | height |
| ---- | ------ |
| `sm` | 28px   |
| `md` | 36px   |
| `lg` | 44px   |

`Button`, `IconButton`, `TextField`, `SelectField`, `Select`, `SegmentedControl`
and `SearchField` use this scale. Width is the host's: fields and selects are
full-width by default, `SegmentedControl` takes `full`, and `IconButton` is a
square. Under 640px (`max-sm:`) and under any finger (`touch:`, the preset's variant for `@media (pointer: coarse)`, which a tablet matches at any width) the controls are 44px. The preset adds its curves under new names (`ease-ui-*`) and leaves Tailwind's own `ease-*` and default curve to the host, because a preset applies to the host's whole app.

Under `prefers-reduced-motion: reduce` the three durations are `0ms`.

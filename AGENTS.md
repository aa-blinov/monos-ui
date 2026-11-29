# AGENTS.md: agent context for `monos-ui`

`@monos/ui` is a Svelte component kit written in Svelte 4 syntax that also runs on Svelte 5: 107 components in `src/components/` (plus 4 private parts in `internal/`), a Tailwind preset, a CSS token layer with six themes in light, dark and system mode, and TypeScript declarations in `types/`. The package ships source. There is no library build.

## Run / build / test

```bash
npm install              # install the dev dependencies
npm run dev              # gallery at http://127.0.0.1:5180
npm test                 # vitest, 314 tests in 20 files in tests/
npm run check            # svelte-check against jsconfig.json
npm run lint             # ESLint 9, JS and Svelte, zero warnings
npm run format:check     # Prettier, including .svelte files
npm run build:themes     # regenerate src/styles/themes.css from src/themes.js
npm run build:types      # regenerate types/ from the components and the src/ entry modules
npm run build:gallery    # production build of the gallery into dist-gallery/
```

`npm run dev` serves `gallery/`, not a demo app for the package. It is the only place the components run together, and the fastest way to see a visual change in all six themes.

## Where things live

| Path                       | What it is                                                                                                                                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/`          | 107 components in Svelte 4 syntax. Every file is exported from `src/index.js`; the 4 in `internal/` are private.                                                                                                                                          |
| `src/index.js`             | The public surface: components, `tooltip`, `HOVER_DELAY`, `createShortcuts`, `shortcuts`, `formatRelative`, the toast store, `copyText`, the motion helpers, the themes, `fieldControlClass`, the fonts and profiles, `layoutMindMap` and `measureLabel`. |
| `src/chat.js`              | The `@monos/ui/chat` subpath for the three conversation components.                                                                                                                                                                                       |
| `src/themes.js`            | The six palettes, each with a `light` and a `dark` object, plus `themeNames` and `modes`.                                                                                                                                                                 |
| `src/theme-css.js`         | `renderThemesCss`, `readableStatus` and the variable maps. Shared by the build and the tests.                                                                                                                                                             |
| `src/styles/tokens.css`    | Geometry, type, motion and z-index tokens.                                                                                                                                                                                                                |
| `src/styles/themes.css`    | Generated colour blocks. Never edit by hand.                                                                                                                                                                                                              |
| `src/styles/base.css`      | Optional page base: body colour, focus ring, selection, scrollbars, placeholders.                                                                                                                                                                         |
| `src/styles/index.css`     | Imports fonts, tokens, themes, base and profiles in that order.                                                                                                                                                                                           |
| `src/tailwind-preset.js`   | Semantic colour, radius, font, spacing, shadow, duration and z-index names.                                                                                                                                                                               |
| `src/motion.js`            | The motion helpers (`pop`, `rise`, `fade`, `sheet`, `collapse`, `listFlip`, `disclosure`, `createIndicator`, `animateElement`), the curves (`EASE`, `EASE_CSS`, `cubicBezier`) and `DURATION`.                                                            |
| `src/floating.js`          | Placement, portal, shortcut-name and fuzzy-match helpers for the overlays, and the reading-direction helpers `isRtl` and `logicalKey`; internal.                                                                                                          |
| `src/shortcuts.js`         | `createShortcuts()` and the `shortcuts` action (public), plus `shortcutMatcher` and `isTextField` used by the menu bar and the help dialog.                                                                                                               |
| `src/sortable.js`          | Pointer drag, edge scrolling and drop maths shared by `SortableList` and `KanbanBoard`; internal.                                                                                                                                                         |
| `src/scroll-lock.js`       | The one page scroll lock every overlay shares; internal.                                                                                                                                                                                                  |
| `src/overlay-stack.js`     | The order overlays opened in: Escape closes the top one, Tab stays in the top modal; internal.                                                                                                                                                            |
| `src/color.js`             | Hex, RGB and HSV maths for the colour panel; internal.                                                                                                                                                                                                    |
| `src/media-keys.js`        | The shortcuts both media players answer; internal.                                                                                                                                                                                                        |
| `src/toast.js`             | `toasts`, `toast`, `dismissToast`, `clearToasts`; the queue keeps four.                                                                                                                                                                                   |
| `src/tooltip.js`           | The `tooltip` action and `HOVER_DELAY` (450 ms).                                                                                                                                                                                                          |
| `gallery/`                 | The visual reference. `gallery/sections/` has one file per section.                                                                                                                                                                                       |
| `tests/`                   | 20 Vitest suites, `setup.js` and 16 component harness fixtures.                                                                                                                                                                                           |
| `types/`                   | TypeScript declarations. Generated by `scripts/build-types.js`, except the hand-written `types/helpers.d.ts` for the JS modules.                                                                                                                          |
| `scripts/build-themes.js`  | Writes `src/styles/themes.css` and prints the block count.                                                                                                                                                                                                |
| `scripts/build-types.js`   | Writes `types/` (`npm run build:types`); `renderTypes()` is what the drift test compares.                                                                                                                                                                 |
| `scripts/check-svelte5.js` | Compiles every component with a Svelte 5 installed beside the project (CI uses `.svelte5`).                                                                                                                                                               |
| `scripts/audit-gallery.js` | Opens the built gallery in Chromium, Firefox and WebKit: errors, sideways scroll, axe, section pictures.                                                                                                                                                  |
| `docs/`                    | Architecture, the component API, tokens and the Monos migration map.                                                                                                                                                                                      |

## Traps

- **`themes.css` is generated.** Edit `src/themes.js`, run `npm run build:themes`, and commit both. `tests/themes.test.js` compares the committed CSS with `renderThemesCss(themes, modes)` and fails on any drift. The `data-mode="system"` blocks and their `prefers-color-scheme` media query come from `src/theme-css.js`, not from the palette data.
- **`types/` is generated too.** After changing a component's props, events, slots or header comment, or an entry module's exports, run `npm run build:types` and commit `types/`. `tests/types.test.js` fails when the committed declarations differ from `renderTypes()`, and compiles a strict consumer file against them. A prop's type comes from its default; a header line such as `variant: primary | secondary` becomes a literal union, so keep those lines true. `types/helpers.d.ts` is written by hand: a new export from a JS module needs a declaration there.
- **A component may not hold a colour.** `tests/contract.test.js` fails on a `#hex` or an `rgb()` inside `src/components/`. Read a token or a preset name.
- **A new component needs an export.** The same contract test walks `src/components/*.svelte` and requires a matching line in `src/index.js`.
- **Tailwind purges the kit's classes.** A consumer has to add `./node_modules/@monos/ui/src/**/*.{svelte,js}` to `content` (the tooltip and the field helper keep class names in `.js`); the preset alone is not enough.
- **There is no library build.** `npm run build:gallery` builds the gallery only. The publishable artefact is `src/` and `types/` (the CSS entries live in `src/styles/`), listed in the `files` field of `package.json`. Every `exports` entry with JavaScript lists its `types` condition first; keep it first when adding a subpath.
- **CI is `ci.yml`.** The `kit` job runs `npm ci`, `npm test`, `npm run check`, `npm run lint`, `npm run format:check` and `npm run build:gallery` on Node 22, then installs Svelte 5 with `--no-save` into `.svelte5` and runs `scripts/check-svelte5.js`, which fails on any compile error or non-accessibility warning. The `audit` job builds the gallery and runs `scripts/audit-gallery.js` in Chromium, Firefox and WebKit, with Playwright 1.49.1 and axe-core 4.10.2 installed with `--no-save` into `.audit` and pinned in the workflow (they are not dependencies of the kit; do not add them to `package.json`). It fails on a page or console error, on sideways scroll at 320, 375, 768, 1024, 1280 or 1920px in LTR or RTL, and on any axe violation in all 6 themes x 2 modes in Chromium and one pass in the others; it uploads per-section pictures as the `gallery-pictures` artifact. Pixels are not compared, on purpose: text renders differently per system, so a baseline from one machine fails on another. The scaffold's `test.yml` duplicated the kit job and is gone; `release.yml` triggers on a tag and publishes the changelog, and builds nothing, because the kit ships source.
- **The Node runtime is written in two places.** `package.json` declares `engines.node` as `^18.0.0 || >=20.0.0`; `ci.yml` installs Node 22. A manifest without an `engines.node` value fails HS210, and the checker does not compare the range with the workflow, so the two have to be kept in step by hand.
- **The version appears in three places.** `package.json`, `CHANGELOG.md` and the README status line must agree.
- **The gallery is not imported by consumers.** It uses the same `src/index.js` as a consumer, but its section files are not part of the package `files` list.
- **Motion goes through `src/motion.js`, with `in:` and `out:`, never `transition:`.** Svelte 4 asks a `transition:` once and reuses the answer, so an exit would get the entrance timing. A component never writes its own keyframes or curve; the one exception is a looping indicator (`Progress`, `Spinner`, `Skeleton`), which has no entrance or exit. `tests/setup.js` makes Svelte frames finish at once, so a test that checks an overlay is gone waits one turn for its exit.
- **Tests run in jsdom, not a browser.** Layout-dependent numbers (actual pixel widths, real scroll positions) are not covered; a visual change still needs the gallery, and the CI audit covers overflow and axe in real engines. `tests/setup.js` makes `focus()` do nothing inside `.invisible`, `.hidden` or `[hidden]`, as a browser does; it caught menus that focused their first item before the panel was visible. A test that focuses something in a hidden box is testing a bug.
- **Write start and end, never left and right.** Use `ms`/`me`, `ps`/`pe`, `start`/`end`, `border-s`/`border-e`, `text-start`/`text-end`, and read Left/Right arrows through `logicalKey` from `src/floating.js` (pixel maths through `isRtl`). `tests/rtl.test.js` fails on a physical side class in a component; the allow-list is `CodeBlock`, `DeviceFrame`, `MindMap`, `ColorPanel`, `Drawer`, `Fab` and `Toaster`, each physical on purpose. Code, PIN boxes, the media timeline, the colour field and shortcut sequences are `dir="ltr"` on purpose. Check a layout change with the gallery's Direction switch.
- **Svelte 5 runs the components in legacy mode.** Keep Svelte 4 syntax (`export let`, `on:`, `<slot>`, `$:`); no runes in `src/components/`. The repository develops on Svelte 4; CI's Svelte 5 compile is the guard, and any Svelte 5 warning that is not an accessibility hint fails it.

## Style / safety rails

- **Comments explain why, never what.**
- **No emojis in any file.** The house style bans them and the checker fails on them.
- **No literal colours in components.** The contract test is the enforcement, not a convention.
- **Do not edit `src/styles/themes.css`** or add a palette value outside `src/themes.js`.
- **Do not add a dependency without a reason written down next to it.** The runtime has two peer dependencies: Svelte 4 or 5 and Tailwind 3.4.
- **Do not add locale strings, fetch calls or application imports to `src/components/`.** Labels are props or slots; data belongs to the host.
- **Do not weaken a test to make a change pass.** If the contract is wrong, change the contract and the test in the same commit.
- **Do not remove functionality that looks intentional.** Ask first; the changelog records why the current behaviour exists.

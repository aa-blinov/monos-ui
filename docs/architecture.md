# Architecture

`@monos/ui` is a source package. It publishes Svelte components, a CSS token layer, a Tailwind preset and TypeScript declarations; the consumer's bundler compiles the components and the CSS. There is no library build, no compiled JavaScript bundle and no runtime theme provider.

## The package

The entry points are declared in `package.json`:

| Entry                       | File                     | What it carries                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@monos/ui`                 | `src/index.js`           | 145 components, `tooltip`, `HOVER_DELAY`, `createShortcuts`, `shortcuts`, `formatRelative`, `toasts`, `toast`, `dismissToast`, `clearToasts`, `copyText`, the motion helpers, `themes`, `themeNames`, `modes`, `fieldControlClass`, `fonts`, `fontNames`, `DEFAULT_FONT`, `profiles`, `profileNames`, `layoutMindMap`, `measureLabel`, `createForm` and its rules, `checkTheme`, `themeCss`, `fixTheme` |
| `@monos/ui/motion`          | `src/motion.js`          | `pop`, `rise`, `fade`, `sheet`, `collapse`, `listFlip`, `disclosure`, `createIndicator`, `DURATION`, `EASE`, `EASE_CSS`, `cubicBezier`, `animateElement`, `reducedMotion`                                                                                                                                                                                                                               |
| `@monos/ui/styles.css`      | `src/styles/index.css`   | `fonts.css`, `tokens.css`, `themes.css`, `base.css`, `profiles.css`                                                                                                                                                                                                                                                                                                                                     |
| `@monos/ui/tokens.css`      | `src/styles/tokens.css`  | Geometry, type, motion, z-index                                                                                                                                                                                                                                                                                                                                                                         |
| `@monos/ui/themes.css`      | `src/styles/themes.css`  | The colour blocks                                                                                                                                                                                                                                                                                                                                                                                       |
| `@monos/ui/tailwind-preset` | `src/tailwind-preset.js` | Semantic utility names                                                                                                                                                                                                                                                                                                                                                                                  |
| `@monos/ui/themes`          | `src/themes.js`          | Palette data                                                                                                                                                                                                                                                                                                                                                                                            |

`src/index.js` is a flat list of re-exports. `tests/contract.test.js` reads the component directory and fails when a `.svelte` file has no matching export, so the surface cannot drift from the directory.

The package `files` field ships `src`, `types`, `docs`, `DESIGN.md`, `README.md`, `CHANGELOG.md` and `LICENSE`. The gallery, the tests and the scripts stay in the repository.

`package.json` names `types/index.d.ts` in `types`, and every JavaScript entry in `exports` lists a `types` condition first, because TypeScript takes the first condition that matches. Everything in `types/` is generated by `scripts/build-types.js` except `types/helpers.d.ts`, which describes the JavaScript modules by hand. See "TypeScript declarations" below.

## The token layer

Two kinds of token, with different sources.

**Geometry and motion** are fixed for every theme and live in `src/styles/tokens.css`: `--ui-font`, `--ui-radius` (6px), the control and icon sizes, the spacing scale, the three shadows, three durations and three easing curves, and three z-index values. Four more tokens are derived in CSS with `color-mix()`: `--ui-line-strong`, `--ui-line-control`, `--ui-focus` and `--ui-selection`. They reference the colour variables rather than copying a value, and they are declared on `:root` and again on every `[data-theme]` and `[data-mode]` element, because a custom property resolves its `var()` where it is declared: a themed region below the root gets them from its own palette.

**Colour** is per theme and per mode. `src/themes.js` holds six palettes, each a `light` and a `dark` object with thirteen keys (`bg`, `surface`, `surface2`, `ink`, `inkSoft`, `inkFaint`, `inkMuted`, `line`, `accent`, `danger`, `warning`, `success`, `info`). `src/theme-css.js` maps those keys to the public variable names and renders the CSS:

```
src/themes.js
    |
    v
renderThemesCss(themes, modes)
    |   block() for each palette and mode
    |   readableStatus() for the five *-text roles
    v
src/styles/themes.css
```

`renderThemesCss` writes fourteen blocks for the fixed modes: the Gruvbox light defaults on `:root`, a Gruvbox dark block on `:root[data-mode="dark"]:not([data-theme])`, and one block per theme and mode on `[data-theme="…"][data-mode="…"]`. Because the default block has no attribute selector, a page with no attributes is Gruvbox light, and a page with only `data-mode="dark"` is Gruvbox dark. A page with a theme but no mode has no matching block; it falls back to the `:root` defaults.

`data-mode="system"` adds fourteen more: a light block for `:root[data-mode="system"]:not([data-theme])` and for each theme, and the same seven selectors with the dark values inside `@media (prefers-color-scheme: dark)`. The page follows the operating system without a script in the host. Every block sets `color-scheme` to its mode.

`readableStatus(signal, palette)` is the part that is not a plain copy. It measures the signal against `--ui-bg` and `--ui-surface`; if the contrast is below 4.5 on either, it mixes the signal toward black on a light palette or toward white on a dark one, in 1% steps, until both pass. The hue stays; the word becomes readable. The same function runs in the build and in the test, so a palette that cannot pass is caught before it ships.

The Tailwind preset names the variables: `bg-canvas`, `bg-surface`, `text-ink`, `border-line`, `text-danger`, `rounded-ui`, `shadow-rest`, `duration-fast`, `z-modal` and the rest. Colour values in the preset are `var(--ui-…)` strings, which means Tailwind's `/opacity` modifier does not work on them; a translucent surface uses `color-mix()` instead.

## The component layer

Every component is a Svelte 4 single-file component under `src/components/`. Labels, messages and data arrive as props or slots. There are no locale files, stores, fetch calls or application imports in the directory.

The components share a small set of conventions:

- A `class` prop is exposed through `let className = ''; export { className as class };` in 144 of the 145 components, so a host can extend the root element without a wrapper. `Spinner` is the exception.
- User-facing values are bindable props (`value`, `open`, `selected`, `files`, and so on), and events are forwarded with `on:click`, `on:input` and their siblings.
- A control whose value is not a native input (`Select`, `Combobox`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `ColorPicker`, `Rating`, `TagInput`, `Switch`, `RangeSlider`) takes `name` and renders hidden inputs, so a native form or a SvelteKit form action receives the value without script. `Slider` puts `name` on its own range input.
- The root element uses Tailwind names from the preset, never a palette value. `tests/contract.test.js` fails on a literal hex or `rgb()`.
- Overlays use `Portal` to leave a parent's overflow, and `FocusTrap` for the Tab loop. `Modal` stacks open dialogs: only the top one answers Escape and holds Tab, and a child returns focus to the panel under it.
- `Toaster` renders the queue from `src/toast.js`. The store keeps the last four messages and clears their timers when it drops them. `toast()` returns an id; `duration: 0` keeps a message until dismissal.
- `tooltip` is a Svelte action in `src/tooltip.js`, not a component. It appends one node to the body, waits 450 ms under the pointer, shows immediately on keyboard focus, hides below 640px, and leaves the accessible name to the host element.

There is no inheritance layer. Components compose public parts only: `AlertDialog` wraps `Modal` and `Button`, `DatePicker` uses `Popover` and `Button` and draws its own grid; `DateRangePicker` uses `Popover`, `Calendar` and `Button`; `Calendar` and `Carousel` use `IconButton`; `CodeBlock` uses `CopyButton`; `ColorPicker` uses `Popover` and `internal/ColorPanel.svelte`; `ContextMenu` and `Menubar` draw their lists with `internal/MenuPanel.svelte` and `internal/MenuItem.svelte`; `ShortcutsDialog` uses `Modal`, `SearchField` and `Kbd`; `Table` uses `Button`, `Checkbox` and `Popover` for its columns menu; `Lightbox` uses `IconButton`; `AttachmentCard` uses `IconButton` and `Progress`; `SortableList` and `KanbanBoard` use `LiveRegion` and share their drag logic in `src/sortable.js`. The `internal/` parts and `src/sortable.js` are not exported. Motion comes from `src/motion.js`, placement and the reading-direction helpers from `src/floating.js`, the shared scroll lock from `src/scroll-lock.js`, the Escape order from `src/overlay-stack.js`, colour maths from `src/color.js`, and the shortcut registry from `src/shortcuts.js`. The rest are standalone and share class strings, which keeps a change to one control from rippling through the set at the cost of repeating those strings in a few files.

## The build

There are three build commands and one test runner.

```
npm run build:themes     node scripts/build-themes.js
                         src/themes.js + src/theme-css.js -> src/styles/themes.css
npm run build:types      node scripts/build-types.js
                         src/components/*.svelte -> types/components/*.svelte.d.ts
npm run build:gallery    vite build
                         gallery/ -> dist-gallery/
npm test                 vitest run
                         tests/**/*.test.js in jsdom
```

`vite.config.js` sets `root: 'gallery'` and `outDir: '../dist-gallery'`, so the gallery build never touches the package source. `vitest.config.js` uses the Svelte plugin with hot reload off and the jsdom environment.

`themes.css` is committed. That is a deliberate trade: a consumer can import the CSS without running Node, and the cost is that the generated file can fall out of date. `tests/themes.test.js` regenerates it in memory and compares, so drift fails CI rather than reaching a release.

There is no `dist/` for the library. `npm run build:gallery` is not a package build, and the `files` field does not include `dist-gallery`.

CI (`.github/workflows/ci.yml`) has two jobs. `kit` runs the tests, `svelte-check`, ESLint, Prettier and the gallery build on Node 22 against Svelte 5, the version the repository develops on, then compiles every component (`scripts/check-svelte.js`); an error fails, and so does any warning that is not an accessibility hint. `svelte4` installs Svelte 4 and the toolchain that compiles it over the lockfile with `--no-save` and runs the whole test suite and the compile check again. `audit` builds the gallery and opens it in Chromium, Firefox and WebKit through `scripts/audit-gallery.js`, with Playwright 1.49.1 and axe-core 4.10.2 installed with `--no-save` into `.audit` and pinned in the workflow; neither is a dependency of the kit. It fails on any page or console error, on sideways scroll at 320, 375, 768, 1024, 1280 and 1920px in both reading directions, and on any axe violation, in all six themes and both modes in Chromium and in one pass in the others. It saves a picture of every section and uploads them as the `gallery-pictures` artifact. There is no pixel comparison: text renders differently on each system, so a baseline made on one machine fails on another; the pictures are for a person to look through and the checks are the gate.

## TypeScript declarations

`scripts/build-types.js` reads each component with Svelte's own parser and writes a `SvelteComponent` declaration with its props, events, slots and exported methods. A prop's type comes from its default: a string default types a string, an array an array, an arrow function a function, and `null` or `undefined` stays open. A line in the component's header comment such as `variant: primary | secondary` turns that prop into a literal union, and a doc comment above an `export let` becomes its JSDoc. `types/helpers.d.ts` is written by hand for the JavaScript modules (themes, toast, motion, the shortcut registry and the rest). The entry files (`types/index.d.ts`, `chat.d.ts`, `motion.d.ts` and the other subpaths) are generated from the matching `src/` module and re-export from the component declarations and from `helpers.d.ts`.

`tests/types.test.js` regenerates the declarations in memory and fails when the committed `types/` differs, the same way the theme test guards `themes.css`, and it compiles a strict consumer file against the declarations so a broken type or a missing export fails before release. After a change to a component's props, events or slots, run `npm run build:types` and commit `types/`.

## Reading direction

The kit lays out from the reading start, so it works in `dir="rtl"` without a second stylesheet.

- **Classes.** Components write logical Tailwind classes: `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `border-s`/`border-e`, `text-start`/`text-end`. `tests/rtl.test.js` fails on a physical side class (`ml-*`, `pr-*`, `left-*`, `text-left` and the like) in any component except an allow-list of parts that never mirror or take a physical side on purpose: `CodeBlock`, `DeviceFrame`, `MindMap`, `ColorPanel`, `Drawer`, `Fab` and `Toaster`. `SidebarItem` and `TreeView` indent with `padding-inline-start`.
- **Keys.** `logicalKey(event)` in `src/floating.js` swaps Left and Right when the element sits in right-to-left text, and `isRtl(node)` reads the computed direction (the nearest `dir` attribute in a test DOM). Tabs, toolbars, toggle groups, menus and the menu bar, the tree, the calendars, the carousel, the lightbox, sortable lists and the board, the split pane, table column resizing and the rating all read their arrows through it. Up and Down never change.
- **Geometry.** A submenu opens to the left in right-to-left text, and a menu aligned to its trigger's start lines up with the trigger's right edge (`placeNextTo` takes `rtl`). `Carousel`, `SplitPane`, the table resize handle, the lightbox swipe and the `ScrollArea` edge fades turn their pixel maths around. Chevrons that point along the line mirror with `rtl:-scale-x-100`.
- **Portals.** A panel moved to `<body>` copies the computed direction of the place it was written, so a menu opened from a right-to-left region stays right to left on a left-to-right page.
- **Kept left to right.** Code (`CodeBlock`, `pre` in `Prose`), the `PinInput` boxes, the media timeline and its controls, the colour field and keyboard shortcut sequences are `dir="ltr"` in every language, because they are read in that order everywhere. `Drawer` `side`, `Fab` `position` and `Toaster` `position` stay physical: the host names a screen edge.

The gallery has a Direction switch (LTR or RTL) beside the theme and mode, and the CI audit checks sideways scroll in both directions.

## Svelte 5

`peerDependencies` allows `svelte` `^4.0.0 || ^5.0.0`. The components are written in Svelte 4 syntax, and Svelte 5 compiles them in legacy mode, also inside an app that uses runes: a host listens with `on:` and fills slots with `slot=` and `let:`, as in Svelte 4. Svelte 5 implements size bindings (`bind:clientWidth` and its siblings) with `ResizeObserver`, which every current browser has. The repository develops and tests on Svelte 5, and CI runs the full test suite and an every-component compile on both majors. A runes-mode app also drove `Modal`, `Select`, `Tabs`, `Menubar`, `SortableList`, `DatePicker`, `Toaster`, `Table` and `Popover` in Chromium.

## Boundaries

- `src/components/` may import from `../` utilities (`toast.js`, `tooltip.js`) and from other components, but never from an application, a store or an API module.
- No component writes a colour literal. Colour comes from a token or a preset name.
- `src/styles/base.css` is optional; a host that owns `body` imports `tokens.css` and `themes.css` and leaves the base out.
- The gallery imports the public surface (`src/index.js`), not component internals, so it exercises the same entry a consumer uses.
- Documentation changes do not touch `src/`, `tests/`, `.github/` or `package.json`.

## Decisions and costs

**Source distribution.** Consumers compile the `.svelte` files and need the kit's source in their Tailwind `content` list. The gain is that a consumer's Svelte version, compiler settings and CSS pipeline apply to the kit; the cost is that the package cannot be dropped into a project without Tailwind configured to scan it.

**Committed generated CSS.** The build is reproducible and the test catches drift, but a contributor has to remember `npm run build:themes` before committing a palette change. That is the most common way to fail the suite.

**One radius, one face.** The design is constrained on purpose; a new surface does not get a new corner or a new font. The cost is that a host with a different radius cannot restyle the kit without overriding `--ui-radius`, which changes every rectangle at once.

**Derived status words.** The `*-text` roles are computed rather than hand-picked. Adding a theme requires only the thirteen base keys, and the contrast walker fills in the rest. The cost is that the exact word colour is a function of the palette, so it moves when the base colours move.

**Generated type declarations.** The package ships `.d.ts` files beside the `.svelte` source, so a TypeScript host gets props, events and slots checked. They are derived from defaults and header comments rather than written per prop, which keeps them in step with the source at little cost; the cost is that a prop with a `null` default is typed loosely, and a contributor has to run `npm run build:types` after changing a component's props. The drift test catches a forgotten run.

**Logical sides.** Writing `start` and `end` everywhere makes right-to-left text work without a second layout, at the price of a test that refuses `left` and `right` and a short allow-list for the parts that mean a physical edge.

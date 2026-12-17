# @monos/ui

A Svelte component kit for Svelte 4 and 5: 162 components, a Tailwind preset, and a plain-CSS token layer with six themes in light and dark. The tokens work without Svelte or Tailwind; the components are source files that your bundler compiles.

[![test](https://github.com/aa-blinov/monos-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/aa-blinov/monos-ui/actions/workflows/ci.yml) [![the gallery](https://img.shields.io/badge/gallery-live-7a9e9f)](https://aa-blinov.github.io/monos-ui/)

The interface kit extracted from [Monos](https://github.com/aa-blinov/monos): warm paper, one radius, ranked buttons and a focus ring that belongs to the theme. The design system itself, in one page: [DESIGN.md](DESIGN.md).

> **Status:** 3.10.0, source distribution with TypeScript declarations. Runs on Svelte 4 and on Svelte 5 (legacy mode, also inside a runes app). Not on npm yet; install from this repository.

**Live gallery:** [aa-blinov.github.io/monos-ui](https://aa-blinov.github.io/monos-ui/)

![The kit's gallery: palette, type, buttons and fields](docs/preview.png)

---

## Install and quick start

```bash
# from GitHub, until it is published on npm
npm install github:aa-blinov/monos-ui svelte tailwindcss
```

Peer dependencies: `svelte@^4 || ^5` and `tailwindcss@^3.4`.

### 1. Tailwind preset

```js
// tailwind.config.js
import ui from '@monos/ui/tailwind-preset';

export default {
  presets: [ui],
  content: ['./src/**/*.{svelte,js}', './node_modules/@monos/ui/src/**/*.{svelte,js}'],
};
```

The preset names the semantic colours (`bg-canvas`, `bg-surface`, `text-ink`, `border-line`, `border-line-control`, `bg-scrim`), the one radius (`rounded-ui`), the whisper sizes, the shadows, the durations and curves (`duration-exit`, `ease-ui-out`, `ease-ui-in`, `ease-ui-in-out`) and the z-layers, and adds a `touch:` variant for `@media (pointer: coarse)`, registered with a small plugin from `tailwindcss/plugin`. It leaves Tailwind's own names alone. The kit's own `.js` files carry class names too, so the `content` glob above includes them. Components use those names, never raw palette values.

### 2. Styles

```js
import '@monos/ui/styles.css';
```

`styles.css` brings the Medeo faces, the geometry tokens, all six themes, the optional base (page colour, font, focus ring, scrollbars, placeholders) and the device profiles. If your product owns `body`, import `@monos/ui/fonts.css`, `@monos/ui/tokens.css` and `@monos/ui/themes.css` instead, plus `@monos/ui/profiles.css` if you set `data-profile`. Without `fonts.css` the kit's `--ui-font` names a face the page never loads, and text falls back to the system monospace.

### 3. Pick a theme

No JavaScript needed:

```html
<html data-theme="gruvbox" data-mode="dark"></html>
```

Themes: `gruvbox`, `github`, `dracula`, `nord`, `solarized`, `catppuccin`. Modes: `light`, `dark`, and `system`, which follows the operating system's light or dark setting through `prefers-color-scheme`, live and without a script. Without attributes the page is Gruvbox light; `data-mode="dark"` alone is Gruvbox dark.

A brand's own colours become a seventh theme with the same guarantees. `checkTheme(palette)` holds a light and a dark palette to every contrast rule the built-in themes pass. `themeCss('brand', palette)` writes the `[data-theme="brand"]` blocks, and `fixTheme` darkens or lightens a failing ink ramp while keeping its hue. The gallery's **Your theme** section does it in the browser. See [Your own theme](docs/tokens.md#your-own-theme).

### 4. Write a screen

```svelte
<script>
  import { Button, Card, Modal, TextField } from '@monos/ui';
  let open = false;
</script>

<Card interactive on:click={() => (open = true)}>
  <p class="text-sm font-bold">A note</p>
  <p class="mt-1 text-xs text-ink-soft">Warm paper, one radius, no decoration.</p>
</Card>

<Button on:click={() => (open = true)}>New note</Button>

<Modal bind:open title="New note" description="The title becomes the file name.">
  <TextField label="Title" placeholder="Untitled" />
  <svelte:fragment slot="footer">
    <Button variant="secondary" on:click={() => (open = false)}>Cancel</Button>
    <Button on:click={() => (open = false)}>Create</Button>
  </svelte:fragment>
</Modal>
```

## What it does

- **A component set, not an app shell.** 150 components cover actions, fields, choices, dates, overlays, commands, feedback, navigation, data, charts, scheduling, editing, documents, shopping, sign-in, ordering, media, layout, phones and chat. The product supplies the content and the routes.
- **One visual system, six palettes.** Every component reads a semantic `--ui-*` role; `data-theme` and `data-mode` swap the values. A new theme is data in `src/themes.js`, not a component branch.
- **Ranked buttons and one radius.** One filled main action per view, a framed secondary, words for the rest. Every rectangle uses the 6px `--ui-radius`.
- **A token layer that stands alone.** `tokens.css` and `themes.css` work in plain CSS or any framework; Svelte is only needed for the components.
- **A Tailwind bridge.** `tailwind-preset.js` exposes the roles as utility names, so host code writes `bg-surface text-ink border-line` instead of arbitrary values.
- **Accessible defaults.** The focus ring is a theme token. Text roles clear WCAG AA on the page and on a card in all twelve theme and mode pairs. Overlays trap and restore focus.
- **Native forms.** Custom controls take `name` and render hidden inputs, so a plain `<form>` or a SvelteKit form action receives their values.
- **Right-to-left text.** Layout is written in start and end, arrow keys follow the reading direction, and a test keeps physical sides out.
- **Typed.** TypeScript declarations ship in `types/`, generated from the components and checked against them in CI.
- **The gallery is the reference.** Every component is shown in every theme, both modes and both reading directions; the gallery is built from the same source a consumer imports.

### Components

| Component                                    | What it is                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `Button`                                     | Ranked action: filled `primary` and `danger`, framed `secondary`, word `text` and `quiet`; `loading`, `full` |
| `IconButton`                                 | 28/36/44px square, outline or ghost, always named by `label`; tooltip by default                             |
| `TextField`                                  | Underline or boxed input with label, hint, error                                                             |
| `TextArea`                                   | The same field, multi-line                                                                                   |
| `ChatPanel`                                  | Conversation region with header, messages and composer slots                                                 |
| `ChatMessage`                                | Neutral message row with host-supplied label, time, content and actions                                      |
| `ChatComposer`                               | Token-based composer frame with before, content and after slots                                              |
| `Select`                                     | Themed listbox: the popup is drawn by the kit                                                                |
| `SelectField`                                | Native select for forms, themed closed control                                                               |
| `Combobox`                                   | Searchable single choice; typed filter, listbox, active descendant                                           |
| `MultiSelect`                                | Searchable multiple choice; chips inside the field                                                           |
| `DatePicker`                                 | ISO string + drawn calendar; `Intl` month and weekday names                                                  |
| `Slider`                                     | Native range, themed track and thumb                                                                         |
| `RangeSlider`                                | Two thumbs on one track for a from-to range; two real range inputs                                           |
| `FileUpload`                                 | Drop zone and file list; `files` is data, not a transport                                                    |
| `Fieldset` / `FormField`                     | Named group; label, hint and error around any control                                                        |
| `SearchField`                                | Pill search with magnifier and clear                                                                         |
| `Checkbox`                                   | 16px box, 24/44px row                                                                                        |
| `Switch`                                     | `role="switch"` row                                                                                          |
| `Chip`                                       | Quiet bordered label; optional remove                                                                        |
| `Badge`                                      | Uppercase status word with optional dot                                                                      |
| `Card`                                       | Surface; `interactive` makes it a button, `selected` marks it                                                |
| `Menu`                                       | Trigger slot + data items; keyboard, outside click, Escape                                                   |
| `Modal`                                      | Focus trap, Escape, backdrop, scroll lock, focus return                                                      |
| `Notice`                                     | Inline status, warning, success or error                                                                     |
| `SegmentedControl`                           | Pressed choice in a group                                                                                    |
| `EmptyState`                                 | Icon, title, sentence, actions                                                                               |
| `Kbd`                                        | Key cap                                                                                                      |
| `Spinner`                                    | Loading ring                                                                                                 |
| `Tabs`                                       | WAI-ARIA tab list; line or pill; arrows, Home/End; panel slot                                                |
| `Accordion`                                  | Disclosure stack; one or many open; heading buttons                                                          |
| `Popover`                                    | Anchored non-modal panel; trigger slot; flips, Escape, outside click                                         |
| `AlertDialog`                                | `role="alertdialog"` confirmation; focus starts on Cancel                                                    |
| `RadioGroup`                                 | Real radios, one name, custom circle                                                                         |
| `Progress`                                   | Determinate and indeterminate bar; tones; reduced motion                                                     |
| `Skeleton`                                   | Reserves the size; pulse stops under reduce motion                                                           |
| `Avatar`                                     | Image or initials; five sizes; status dot                                                                    |
| `Table`                                      | Sortable, selectable data table; resizable and hideable columns, virtual rows, cell slot                     |
| `Toaster` / `toast`                          | Queue, auto-dismiss, actions; danger is an alert                                                             |
| `Breadcrumbs`                                | Path back up; the last item is the current page                                                              |
| `PageHeader`                                 | Title, sentence and actions; heading level is a prop                                                         |
| `Pagination`                                 | First, last and the current neighbourhood; real ellipsis                                                     |
| `Drawer`                                     | Modal side panel with focus trap, scroll lock and focus return                                               |
| `Prose`                                      | Reading column for Markdown: measure, rhythm, code, tables                                                   |
| `Container` / `Stack` / `Grid`               | Page column; one-dimensional stack; equal or auto-fit tracks                                                 |
| `Section` / `Separator`                      | Vertical rhythm; a hairline, decorative or semantic                                                          |
| `Stepper`                                    | Step sequence, current check and optional clicking                                                           |
| `NavItem`                                    | One navigation row; link or button, active state                                                             |
| `List` / `DescriptionList`                   | Rows with icon/meta; term and description                                                                    |
| `Portal` / `FocusTrap`                       | Move an overlay out of its parent; keep Tab inside a region                                                  |
| `Tooltip` / `tooltip`                        | Hint on any element; one look, 450 ms, never on a phone                                                      |
| `TopBar`                                     | Phone navigation bar: back, title, actions; pads the top safe area                                           |
| `BottomNav`                                  | Phone tab bar of three to five destinations; badge, current mark, pads the home indicator                    |
| `BottomSheet`                                | Modal panel from the bottom edge; focus trap, Escape, backdrop, drag-down to close                           |
| `ListRow`                                    | 44px touch row: icon, title, second line, value, chevron; link or button                                     |
| `Fab`                                        | Floating action pill with a word, above the home indicator                                                   |
| `MindMap`                                    | SVG mind map from a tree: both-sided or rightward, fold, pan, zoom, arrow-key tree navigation                |
| `DeviceFrame`                                | Preview frame at a profile's real screen size: desktop, laptop, tablet, mobile, watch                        |
| `FontPicker`                                 | Cards that show each typeface in itself; Medeo Mono, Medeo Sans and Medeo Pixel ship with the kit            |
| `FieldControl` / `fieldControlClass`         | A native input, textarea or select with the kit's field look, for a host that keeps its own label            |
| `FilterChip`                                 | Pressed filter in a row; `aria-pressed`, stronger edge when on                                               |
| `Sidebar` / `SidebarSection` / `SidebarItem` | Desktop navigation column: named sections, rows with icon, count and current mark                            |
| `TagInput`                                   | Tags typed into a field with suggestions; Enter or comma adds, Backspace removes                             |
| `AudioPlayer` / `VideoPlayer`                | Players in the theme: seek with buffering, speed, volume, captions, full screen, the usual shortcuts         |
| `CommandPalette`                             | Find and run anything: loose matching, groups, platform shortcuts, page-wide hotkey                          |
| `ContextMenu`                                | Menu at the pointer: right click, long press, Shift+F10; submenus cascade or drill in on a phone             |
| `TreeView`                                   | WAI-ARIA tree: one tab stop, arrows, typeahead, indent guides                                                |
| `SplitPane`                                  | Resizable window splitter: drag or keys, collapse, double-click reset, stacks below a width                  |
| `NumberField`                                | Spinbutton with step, bounds, units, `Intl` format and repeating buttons                                     |
| `Calendar`                                   | Month grid in the page; single or range, one or two months, marked days                                      |
| `DateRangePicker`                            | Field for a span of days with presets; two months on a wide screen                                           |
| `TimePicker`                                 | Time typed as people say it or picked from a list; locale display                                            |
| `Toggle` / `ToggleGroup`                     | Pressed buttons alone or in a group, single or multiple                                                      |
| `Toolbar`                                    | One tab stop for a row of controls; arrows move inside                                                       |
| `CodeBlock` / `CopyButton`                   | Code with file name, line numbers, highlighted lines and copy; a copy button that says so                    |
| `ScrollArea`                                 | Native scrolling with a thin bar and a fade where content is hidden                                          |
| `HoverCard`                                  | Rich preview on hover and keyboard focus                                                                     |
| `PinInput`                                   | One-time code boxes; paste and autofill fill them all                                                        |
| `ColorPicker`                                | Swatch radiogroup with an optional custom colour                                                             |
| `Timeline` / `Stat`                          | Activity feed; a metric with its change in words and a sparkline                                             |
| `Rating`                                     | Stars as a radiogroup, or a read-only score                                                                  |
| `Carousel`                                   | Scroll-snap slides with buttons, dots and an announced position                                              |
| `VirtualList`                                | Windowed list for thousands of fixed-height rows                                                             |
| `VisuallyHidden` / `LiveRegion`              | Text for screen readers only; a polite or assertive announcer                                                |
| `InlineEdit`                                 | Text that becomes a field where it stands; F2 or Enter, Escape restores, validation                          |
| `MentionTextarea`                            | Textarea that completes `[[links]]`, `#tags` and `@people` from the host's suggestions                       |
| `Lightbox`                                   | Full-screen picture viewer: arrows, zoom, pan, pinch, swipe, thumbnails                                      |
| `AttachmentCard`                             | One attached file: kind icon or preview, size, upload progress, download and remove                          |
| `SortableList`                               | List reordered by drag or keyboard, every step announced                                                     |
| `KanbanBoard`                                | Columns of cards moved by drag or keyboard; snaps sideways on a phone                                        |
| `Menubar`                                    | Application menu bar: one tab stop, arrows, submenus; folds into one button on a phone                       |
| `ShortcutsDialog` / `createShortcuts`        | Keyboard help with search; one registry that runs the keys and warns about clashes                           |
| `Meter`                                      | A level against a maximum, with low, high and optimum bands                                                  |
| `RelativeTime` / `formatRelative`            | "2 minutes ago" in a `<time>` element that refreshes itself                                                  |

Full props, events and slots: [docs/components.md](docs/components.md). Tokens: [docs/tokens.md](docs/tokens.md). Moving Monos itself onto the kit: [docs/migrating-monos.md](docs/migrating-monos.md).

## Configuration

The package exposes its components, styles, tokens, theme data, and a focused chat entry point; there is no runtime configuration object.

| Entry point                           | What it gives you                                                                                                                                                            |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@monos/ui`                           | The 150 components, the tooltip action, the shortcut registry, the toast store, `copyText`, the motion helpers, themes, `createForm`, `checkTheme` / `themeCss` / `fixTheme` |
| `@monos/ui/chat`                      | The three chat components without importing the full component surface                                                                                                       |
| `@monos/ui/motion`                    | `pop`, `rise`, `fade`, `sheet`, `collapse`, `listFlip`, `disclosure`, `createIndicator`, the curves and `reducedMotion`                                                      |
| `@monos/ui/styles.css`                | `fonts.css`, `tokens.css`, `themes.css`, `base.css` and `profiles.css` in that order                                                                                         |
| `@monos/ui/tokens.css`                | Geometry, type, motion and z-index tokens                                                                                                                                    |
| `@monos/ui/themes.css`                | The colour blocks for every theme and mode                                                                                                                                   |
| `@monos/ui/tailwind-preset`           | Semantic names for Tailwind                                                                                                                                                  |
| `@monos/ui/themes`                    | The palette data, `themeNames` and `modes`                                                                                                                                   |
| `@monos/ui/profiles` / `profiles.css` | The device profiles and their tokens (`data-profile`)                                                                                                                        |
| `@monos/ui/fonts` / `fonts.css`       | The Medeo faces and their `@font-face` rules                                                                                                                                 |
| `@monos/ui/field`                     | `fieldControlClass` for a host's own native fields                                                                                                                           |

| Attribute    | Values                                                            | Default   |
| ------------ | ----------------------------------------------------------------- | --------- |
| `data-theme` | `gruvbox`, `github`, `dracula`, `nord`, `solarized`, `catppuccin` | `gruvbox` |
| `data-mode`  | `light`, `dark`, `system`                                         | `light`   |

Set both attributes on `<html>`. The selectors are `:root`, `:root[data-mode="dark"]:not([data-theme])` and `[data-theme="…"][data-mode="…"]`; anything else falls back to Gruvbox light. `data-mode="system"` uses the light palette and switches to the dark one inside `@media (prefers-color-scheme: dark)`, so a light, dark and automatic choice is one attribute. Colour tokens are plain values, so Tailwind's `/opacity` modifier does not apply to them; use `color-mix()` as the kit does.

### Native forms

`Select`, `Combobox`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `ColorPicker`, `Rating`, `TagInput`, `Switch` and `RangeSlider` take `name` and render hidden inputs, so their values reach a native form submission or a SvelteKit form action:

```svelte
<form method="POST">
  <Select name="theme" options={themeOptions} bind:value={theme} />
  <TagInput name="tag" bind:tags />
  <Switch name="public" bind:checked={isPublic}>Public</Switch>
  <button>Save</button>
</form>
```

`MultiSelect` and `TagInput` send one value per entry under the same name. `Switch` sends `formValue` (`on`) only while it is on, as a checkbox does. `DateRangePicker` sends `<name>-start` and `<name>-end` (or `startName` and `endName`), `RangeSlider` sends `<name>-min` and `<name>-max`. `Slider`, `TextField` and the other native controls take `name` on their own input.

### TypeScript

The package ships declarations in `types/`: `package.json` points `types` at `types/index.d.ts`, and every JavaScript entry in `exports` lists a `types` condition first, so `@monos/ui`, `@monos/ui/chat`, `@monos/ui/motion`, `@monos/ui/themes` and the other subpaths resolve with `moduleResolution: "bundler"`, which is what the declaration test compiles with. Each component is declared with its props, events, slots and exported methods. A prop's type comes from its default value, and a prop whose values the component lists (`variant: primary | secondary | text | quiet | danger` on `Button`) is a literal union, so a wrong value fails to compile. A prop whose default is `null` or `undefined` is typed loosely.

### Right-to-left text

Set `dir="rtl"` on `<html>` or on any region. The components lay out from the reading start, Left and Right swap in every arrow-key widget (tabs, toolbars, toggle groups, menus and the menu bar, the tree, the calendars, the carousel, the lightbox, sortable lists and the board, the split pane, table column resizing, the rating), submenus open to the left and directional chevrons mirror. A menu or popover moved to `<body>` keeps the direction of the place it was opened from. Code, PIN boxes, the media timeline, the colour field and keyboard shortcuts stay left to right on purpose. `Drawer` `side`, `Fab` `position` and `Toaster` `position` name a physical edge and do not mirror.

### Svelte 5

The components are written in Svelte 4 syntax and Svelte 5 runs them in legacy mode, also inside an app that uses runes. Listen with `on:` and fill slots with `slot=` and `let:`, as in Svelte 4. CI runs the whole test suite and compiles every component on Svelte 5 and on Svelte 4. Svelte 5's size bindings need `ResizeObserver`, which every current browser has.

## How it works

Three layers, one direction of dependency:

```
src/themes.js          palette data, six themes, two modes
      |
      v
src/theme-css.js       contrast walker + CSS renderer
      |
      v
src/styles/themes.css  generated and committed
src/styles/tokens.css  geometry, type, motion, z
src/tailwind-preset.js the same names as Tailwind utilities
      |
      v
src/components/*.svelte  150 components reading roles
      |
      v
src/index.js          the public surface
```

`npm run build:themes` turns the palette data into `src/styles/themes.css`. The CSS is committed so a consumer can import it without running the generator; `tests/themes.test.js` regenerates it and fails when the committed file is out of date. The status-word roles (`--ui-danger-text` and siblings) are computed by darkening or lightening the signal until the word clears AA on `--ui-bg`, `--ui-surface` and `--ui-surface-2`, keeping the hue.

Components never write a hex or an `rgb()` value, and never import from an application. `tests/contract.test.js` enforces both, and every `.svelte` file in `src/components/` has to be exported from `src/index.js`.

### Repository layout

```
src/
  components/          the components (internal/ is private)
  styles/
    tokens.css         geometry, type, motion, z
    themes.css         generated palette blocks
    base.css           optional page base
    index.css          all of the above
  themes.js            palette data
  theme-css.js         the generator shared by the build and the tests
  tailwind-preset.js   semantic names for Tailwind
  tooltip.js           the shared tooltip action
  motion.js            the motion helpers and curves
  floating.js          placement, portal, reading direction, key names, fuzzy match (internal)
  shortcuts.js         the shortcut registry and the shortcuts action
  sortable.js          drag-and-drop shared by SortableList and KanbanBoard (internal)
  scroll-lock.js       the shared page scroll lock (internal)
  overlay-stack.js     which overlay answers Escape (internal)
  color.js             colour maths for the colour panel (internal)
  index.js             the public surface
types/                 TypeScript declarations, generated except helpers.d.ts
scripts/               theme and type generators, the Svelte 4 and 5 compile check, the gallery audit
gallery/               the visual reference
gallery/sections/      one component per gallery section
tests/                 contract, contrast and behaviour tests
docs/                  architecture, components, tokens, migration notes
```

## Accessibility

- The focus ring is a 2px line in the theme's ink, drawn by `:focus-visible` and removed for a mouse click.
- `IconButton` requires `label`; `Modal` names itself and traps Tab; `Menu` moves with arrows, Home/End, Escape; `Switch` is a `role="switch"` button.
- Text roles (`ink`, `ink-soft`, `ink-faint`) are tested for WCAG AA on the page and on a card in all twelve theme/mode pairs.
- Tooltips are visual hints only; every control keeps its accessible name without one.
- Touch targets grow to 44px on a phone, including calendar days.
- In right-to-left text the arrow keys follow the reading direction.
- CI opens the gallery in Chromium, Firefox and WebKit and fails on any axe-core violation, in every theme and mode in Chromium.

## Development

```bash
npm install
npm run dev            # gallery at http://127.0.0.1:5180
npm run test           # theme contract + component behaviour
npm run check          # svelte-check
npm run lint           # ESLint (JS + Svelte)
npm run format:check   # Prettier, including Svelte
npm run build:gallery  # production build of the gallery
npm run build:themes   # regenerate src/styles/themes.css after editing src/themes.js
npm run build:types    # regenerate types/ after changing a component's props
```

The gallery is the visual reference: every component, every theme, both modes, both reading directions. It is built from the same source consumers import. There is no library build step: the package ships `src/`, and the consumer's bundler compiles the components.

## License

[MIT](LICENSE), copyright 2026 aa-blinov. The visual system comes from Monos; the kit is a separate package so other products can use it without the app.

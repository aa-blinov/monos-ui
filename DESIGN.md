---
name: '@monos/ui'
description: 'Svelte interface kit (Svelte 4 and 5): warm paper, one 6px radius, ranked buttons, and six themes in light and dark.'
colors:
  primary: '#3c3836'
  canvas: '#fbf1c7'
  surface: '#ebdbb2'
  accent: '#458588'
  danger: '#cc241d'
  line: '#d5c4a1'
typography:
  body:
    fontFamily: "'Medeo Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "'Medeo Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: '20px'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '-0.02em'
rounded:
  md: '6px'
spacing:
  tight: '4px'
  base: '12px'
  roomy: '24px'
---

# Design system: @monos/ui

The kit is a desk under warm light: paper, ink, one corner, and controls that are words before they are boxes. It is extracted from Monos, but it is not the notes app: the editor, the note card, the sidebar and the terminal stay in the product.

**Source of truth.** Colour values live in [`src/themes.js`](src/themes.js); geometry in [`src/styles/tokens.css`](src/styles/tokens.css); the utility names in [`src/tailwind-preset.js`](src/tailwind-preset.js). This file explains the rules; [`docs/tokens.md`](docs/tokens.md) lists the tokens, and [`docs/components.md`](docs/components.md) lists the APIs.

## Overview

Six palettes ship in a light and a dark mode: Gruvbox (the reference), GitHub, Dracula, Nord, Solarized, Catppuccin. A component never names a palette colour; it reads `--ui-bg`, `--ui-ink`, `--ui-line`, `--ui-danger` and their siblings. A theme is a set of values behind those roles, so a new palette is data, not a component change.

The personality is quiet and dense. There is one face, one corner and a small type scale. Depth belongs to hover and overlays, not to importance. The controls are plain but never ambiguous: a button has a rank you can see, a field is an underline, and a badge is a status word.

**Creative North Star: "the paper desk."** Everything sits on a warm ground with a hairline and a 3% shadow. When a screen needs emphasis, it changes the weight of the text or lifts one surface, never the number of colours.

Key characteristics:

- Warm paper and ink, with six interchangeable palettes.
- One 6px radius on every rectangle.
- Ranked actions: one filled main button, a framed second one, words for the rest.
- A small type scale: 30, 24, 20, 14, 12, 11px.
- Focus and state colours come from the theme.

## Colors

Colour is a role. The frontmatter carries the default Gruvbox values; every theme and mode sets the same names.

### Primary

- **Ink** (`#3c3836`): body text, bold button labels, the focus line. This is the darkest text role on a light theme.
- **Accent** (`#458588`): selected options, active navigation and tabs, checked controls, current markers and success confirmations. It is a state signal, not decoration.

### Neutral

- **Canvas** (`#fbf1c7`): the page ground.
- **Surface** (`#ebdbb2`): a card, a panel, a hovered row.
- **Surface 2** (`#d5c4a1`): a track or a pressed state.
- **Line** (`#d5c4a1`): every hairline.

### Status

- **Danger** (`#cc241d`): destructive fills and dots.
- **Warning**, **success** and **info** work the same way. A status word reads its `*-text` sibling (`--ui-danger-text`, and so on), which is darkened on light or lightened on dark until it clears AA on the page and on a card; the hue stays. The signal stays vivid in the dot; the word stays readable.

### Named rules

**The variable rule.** A component reads `var(--ui-…)` or a Tailwind name from the preset. A hex inside a component is a defect.

**The accent rule.** Accents mean selection, activation, current location and success. Keep primary actions neutral; reserve danger for destructive actions. Spending red, orange or yellow on decoration spends their meaning.

**The two surfaces rule.** Text has to clear AA on both `--ui-bg` and `--ui-surface`, because the same sentence can sit on either. On `--ui-surface-2`, the pressed surface, text is written in full `--ui-ink`; status words clear AA there too. Accent-tinted selected surfaces keep `--ui-ink` text; the accent tint and edge carry the state, so the label never depends on a coloured background for contrast. An icon that is the only sign of a control or its state is drawn in `--ui-ink-soft` (3:1 or better everywhere). `--ui-ink-muted` is for decoration and disabled states, never for a sentence.

## Typography

**Display Font:** Medeo Mono, with the system monospace stack behind it.
**Body Font:** Medeo Mono, same stack.

One face at a time. Code stays in the fixed face; nothing else introduces a second family.

The working scale is small: `30px` display, `24px` headline, `20px` title, `14px` body, `12px` interface, `11px` metadata. Metadata is uppercase and tracked; it whispers, it does not compete with the title. The token layer names the two smallest steps: `--ui-text-whisper` (11px) and `--ui-text-whisper-lg` (12px); the rest come from Tailwind's scale.

## Layout

One 4px grid. The spacing tokens are 2, 4, 6, 8, 10, 12, 16, 24, 32px, named from `hair` to `section`. A surface changes the role (card, panel, modal), not the number.

The layout primitives own the page: `Container` has the measure and the gutters, `Stack` handles one axis, `Grid` sets equal or auto-fit tracks, `Section` carries the vertical rhythm and `Separator` draws the hairline. They read the same spacing scale as the controls.

Controls step through 24, 28, 32, 36, 40 and 44px; icons through 12, 14, 16, 20 and 24px. On a phone the primary controls grow to 44px, because a finger is not a pointer. The page column is `Container`'s business; the root element sets no width.

**Start and end, not left and right.** Layout follows the reading direction: a side is `start` or `end`, so the same screen reads correctly in `dir="rtl"`, with the arrows, the chevrons and the submenus turned around. What is read left to right in every language stays that way: code, a PIN, a media timeline, a colour field, a keyboard shortcut. A part that names a screen edge on purpose (a drawer's `side`, the action button's and the toasts' `position`) keeps it physical, and says so in its props.

## Elevation & Depth

Flat at rest, lifted by touch.

A card has `shadow-rest` (`0 1px 2px / 3%`), which reads as paper texture rather than shadow. Hover adds `shadow-lift` and a half-pixel rise; a modal, menu or tooltip uses `shadow-overlay`. Nothing permanent carries a shadow that means "important".

## Motion

Motion is quiet and short, and it explains where a thing came from. There are three curves and three durations, in `tokens.css` and mirrored in `src/motion.js`:

- **Enter** `--ui-ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`): starts fast, lands softly. Everything that arrives.
- **Exit** `--ui-ease-in` (`cubic-bezier(0.4, 0, 1, 1)`): accelerates away, in `--ui-duration-exit` (110ms), quicker than any entrance.
- **Move** `--ui-ease-in-out` (`cubic-bezier(0.65, 0, 0.35, 1)`): a marker gliding between two places, a list making room.

`--ui-duration-fast` (150ms) is for hover and press and for a floating panel's entrance, `--ui-duration-base` (200ms) for dialogs, disclosures and markers. The preset names the curves `ease-ui-out`, `ease-ui-in` and `ease-ui-in-out`; it leaves Tailwind's own `ease-*` and the default curve alone, because a preset applies to the host's whole app.

Every moving part uses the shared helpers, never its own keyframes: a floating panel **pops** from the side of its trigger (opacity, 4px of travel, scale from 0.96), a context menu from the pointer; a dialog or the palette **rises** 8px and settles over a **fading** backdrop; a drawer and a sheet slide from their edge; an accordion and a tree branch **collapse** to their height; the current tab and segment have one marker that glides; a keyed list (toasts, tags, chips) moves its items with **FLIP** instead of letting them jump. An overlay animates its exit as well as its entrance; components write `in:` and `out:`, never `transition:`, because Svelte 4 asks a `transition:` once and would give the exit the entrance timing.

With `prefers-reduced-motion: reduce` the durations are zero, in CSS and in the helpers: every state still changes, nothing travels. The spinner keeps turning, because without it there is no sign that work is happening.

## Shapes

The radius is `6px` for every rectangle: cards, menus, fields, buttons, tags, checkboxes. Density changes size and padding, never the corner. Circles are reserved for things that are round by nature: avatars, radio marks, a slider thumb.

Borders are one hairline in `--ui-line`; hover borders on surfaces use `--ui-line-strong`. The one exception is the edge of a control (a field's underline or frame, a checkbox, a radio, a switch track, a toggle group): it reads `--ui-line-control`, which clears 3:1 against the page and a card in every theme, because a person has to find the control before they can use it (WCAG 1.4.11). A hovered control edge darkens to `--ui-ink-faint`; a focused one turns full `--ui-ink` and doubles to 2px, so focus changes both colour and weight (a field draws its own focus because the ring would sit on the edge it already has). A pressed toggle carries the same edge inside it, so the state does not rest on a fill alone. There is no double frame and no clipped corner.

**Forced colours.** Windows high contrast drops backgrounds and shadows, so no state may live only in a fill. A selected, pressed, checked or active part names a system colour under `forced-colors:`: a part with text (a day, a row, an option, a tab, a segment) draws a `Highlight` outline, because the browser lays a `Canvas` plate under text; a part without text (a checkbox, a radio dot, a switch, a progress fill, an icon toggle) fills with `Highlight`. A focused menu item takes the outline too. Icons share one stroke, `1.7`.

## Components

The component set is documented prop by prop in [`docs/components.md`](docs/components.md). What follows is the design intent.

### Buttons

- **Rank:** one filled main action per view, a framed secondary beside it, and words for everything lower. A person should see which button matters before reading any of them; words alone made the main action and a passing link look the same.
- **Primary:** an ink fill with canvas text. **Danger:** the AA danger colour as the fill, for a main action that destroys something. **Secondary:** a `--ui-line-control` frame with ink text. **Text:** bold ink, no frame. **Quiet:** sentence case, soft ink, no frame, for an action inside a sentence.
- **Shape:** the one radius; padding is horizontal and the height comes from the control scale. Labels stay uppercase and tracked, except Quiet.
- **Hover / Press:** a filled button keeps its fill, so its text never drops below AA: hover adds a halo, press sinks it to 98%. A framed or word button shows a `--ui-surface` plate on hover and `--ui-surface-2` on press, so its area is visible.
- **Focus:** the focus ring is the theme's 2px ink line, keyboard only.

### Inputs and fields

- **Style:** underline row (`h-9`, bottom border) by default; `boxed` for a pill or a contained field.
- **Focus:** a field draws its own focus: its edge turns full ink and doubles to 2px. The page's focus ring is not added on top, since it would sit on the edge the field already has.
- **Error:** the message is an alert, the border takes the danger role, and the error wins over the hint.

### Fields with a list

A choice whose list is part of the interface uses `Select`, a themed listbox. The selected option carries an accent tint and a check; its label stays in ink for AA contrast. A long form may keep the native `SelectField`. A searchable choice is a `Combobox` (one) or `MultiSelect` (several): a field, a filtered listbox and an option named by `aria-activedescendant`.

### Overlays

Menus are a trigger plus data items; arrows, Home/End, Escape and an outside click work, and the first item takes focus when the menu opens. Modals name themselves, trap Tab, lock the page, close on Escape or the backdrop and return focus. Drawers are the side version with the same behaviour. Popovers are anchored and non-modal; they flip when the page runs out of room. Alert dialogs are the one dialog with no close cross and no backdrop dismissal; focus starts on Cancel.

### Feedback and data

Notices are inline, one dot, a title and a sentence. Toasts are transient and live in one region; a danger toast is an alert, the rest are status, and four at a time is enough. Progress is a thin bar with the one radius; indeterminate is a sweep. A skeleton reserves the size the content will take. Tables are for data, not layout: headers sort with a triangle and `aria-sort`, selection is a checkbox column, and a row action belongs in a cell.

### Conversation

`ChatPanel` separates the conversation header, the host's scrollable transcript and the composer. `ChatMessage` stays in the transcript flow with one divider; it does not turn every reply into a card. `ChatComposer` supplies one surface and focus ring around host-owned inputs and actions. The host owns all wording, message rendering, live updates and submit behaviour. Composer controls keep the 44px touch target on a phone.

### Layout and navigation

Breadcrumbs say where the page sits; the last item is the current page, not a link. A page header is a title, a sentence and the actions at the top right. Pagination keeps first, last and the current neighbourhood; a gap is an ellipsis. A stepper is a sequence, not a progress bar. A nav item is one row: a link when it goes somewhere, a button when it acts. The current nav item, selected tab, pressed segment, checked box, radio and switch all use the accent role so state is visible without reading.

### Utilities

`Portal` moves an overlay out of its parent's overflow; `FocusTrap` keeps Tab inside a custom region. `Prose` is the reading column, 70ch wide, with code on one surface and tables on a hairline. `FileUpload` selects and lists files; it does not upload. `DatePicker` draws the calendar grid; the host owns the date logic beyond it.

## Do's and Don'ts

### Do

- **Do** read `var(--ui-*)` or a preset name for every colour, border and shadow.
- **Do** keep every rectangle on `--ui-radius`.
- **Do** give a view one filled main action and let everything else step down to a frame or a word.
- **Do** use the accent role for selected, checked, pressed, active and current states.
- **Do** give every icon-only control a `label`, and keep a tooltip as a hint rather than the name.
- **Do** test a new colour role on both `--ui-bg` and `--ui-surface` in all twelve theme and mode pairs.
- **Do** let text roles carry sentences and keep `--ui-ink-muted` for decoration.

### Don't

- **Don't** write a hex or `rgb()` value inside a component; the contract test fails.
- **Don't** put two filled buttons side by side; a view has one main action.
- **Don't** use accent as a decorative brand colour; it must name a state.
- **Don't** use a status signal where a status word belongs, or the reverse.
- **Don't** invent a second corner size, a second font family or a second icon stroke.
- **Don't** use a clickable table row as a keyboard control; put the action in a cell.
- **Don't** add locale strings, fetch calls or application imports to the kit.

## What the kit does not own

`NoteCard`, `NoteBoard`, `Sidebar`, `Editor`, `TerminalPanel`, the conflict screens, charts, a date engine and an upload transport are product patterns. They may be assembled from these primitives, but their content and behaviour belong to the app. `KanbanBoard` and `SortableList` ship the drag mechanics and the keyboard model for moving things; what the columns mean and where the new order is saved stay with the host. See [`docs/migrating-monos.md`](docs/migrating-monos.md) for the map.

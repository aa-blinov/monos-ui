# Changelog

## 3.10.0

Twelve new components (162 total) plus smoother mobile overlays, swipe deck transitions, and form polish.

### Added

- **Forms:** `CurrencyField`, `PhoneField`, `TransferList`, and `SignaturePad`.
- **Content & dev tools:** `JsonViewer`, `ImageCompare`, `StatusDot`, `Watermark`, and `AspectRatio`.
- **Page & reading utilities:** `ReadingProgress`, `BackToTop`, and `Marquee`.
- **`BottomSheet`:** added `fixed` prop (defaults to `true`) so sheets can open inside a contained frame (such as a phone preview) without locking page scroll.

### Fixed

- **`SwipeDeck`:** unified the front and behind card DOM node per keyed item to eliminate re-render flicker, slowed and smoothed the flight curve, and added an inline `Reset` button in the gallery's empty deck state.
- **`BottomSheet` & `Drawer`:** removed inline `transform` conflict on enter, disabled `backdrop-blur-sm` frame drops, respected `fixed={false}` in `scrollLock`, and passed `{ preventScroll: true }` to `focus()` so opening a sheet never jumps page scroll.
- **`TextArea`:** removed the resize handle and phantom scrollbar on compact (`rows <= 2`) fields.
- **Gallery:** `Preview settings` now closes on outside click and `Escape`, uses commas instead of middots, and loads fonts with `display=block` to avoid FOUT on reload.

## 3.9.0

Visual polish, calmer contrast across all six themes, updated typography preset, and smoother Lightbox zoom.

### Changed

- **Themes (`src/themes.js`, `src/styles/themes.css`):** separated `surface2` and `line` across all 12 palettes, brought `surface / line` borders into a calm `1.37-1.58` corridor, restored descending `ink > inkSoft > inkFaint` hierarchy (all clearing AA), and softened harsh peak glare on dark themes.
- **Typography (`src/fonts.js`, `src/styles/tokens.css`, `gallery/index.html`):** updated the three-face preset to `JetBrains Mono` (default), `IBM Plex Sans`, and `Source Serif 4`.
- **`Table`:** added RTL-safe vertical column dividers (`divide-x divide-line rtl:divide-x-reverse`) and `tabular-nums` for aligned numeric columns.
- **`SegmentedControl` and `Menu`:** concentric inner border radii (`calc(var(--ui-radius) - 2px)`).
- **`Spinner`:** respects `prefers-reduced-motion` via `motion-reduce:animate-none`.
- **Gallery:** replaced full-width section rules with spacing and a short accent mark, aligned the hero install/copy/settings row on one line, hid the sidebar scrollbar until hover, and collapsed `LandingSection` code recipes under `Show code`.

### Fixed

- **`Lightbox`:** deferred `setPointerCapture` until drag or pinch begins so double-click zoom works reliably on the first open, enabled smooth GPU-accelerated wheel zoom without transition lag, and kept the Expo-out curve for double-click and button zoom.

## 3.8.4

A real-browser pass over the gallery at phone to desktop widths, in both reading directions, found one defect left from the 3.5.3 work.

### Fixed

- `AttachmentCard` keeps its file name and size line in their own order on a right-to-left page: the name line is `dir="ltr"`, so the extension stays after the stem instead of jumping in front of it, and the size and uploading lines are isolated in `<bdi>`, so "2.3 MB" no longer reads as "MB 2.3". The `meta` line introduced in 3.8.3 was already isolated the same way.

## 3.8.3

### Added

- `AttachmentCard` gained `meta`: a ready second line (for example "PDF · 2.4 MB" from a messenger) shown instead of the formatted byte size, for files whose size the host only has as text.

## 3.8.2

### Fixed

- `SegmentedControl` in `wrap` mode: the segments kept `h-full`, which against a min-height container resolves to the content height, so the pressed segment floated inside its track instead of filling it. Wrap mode now drops `h-full` and lets the flex stretch fill the track.

## 3.8.1

### Fixed

- `SwipeDeck` painted the card behind over the front one: both wrappers stack by DOM order, and the behind card renders second. The front card now carries `z-[1]`, as a deck's top card must.

## 3.8.0

### Added

- `IconButton` gained `round` (the circle instead of the one radius) and an `xl` size (64px), for the big round actions under a card deck.
- `ListRow` gained a `below` slot under the text column (a progress bar, or a second line that wraps instead of truncating), and its `icon` slot is no longer boxed at 20px, so an `Avatar` can lead the row.

### Fixed

- Placeholders now use `--ui-ink-soft` instead of `--ui-ink-faint`: at field sizes the faint ink fell under readable contrast in several themes.

## 3.7.0

### Added

- `Icon`: one stroke set for the interface (33 names, stroke 1.7 on a 24 grid), so a host no longer carries its own icon component. An unknown name draws nothing.
- `SwipeDeck`: a deck of cards one on top of the other. The front card pulls sideways (recognised only when clearly horizontal, vertical scrolling left to the card), tilts as it goes, flies off past `threshold` and fires `action` with `{ direction, item, index }`; the card behind rises with the pull (`lift`, also the `--lift` custom property). `act('left' | 'right')` flies it the same way from the buttons under the deck. The `card` slot receives `item`, `index`, `offset`, `lift`, `front` and `flying`, so a card can stamp a word on itself while it is pulled.
- `SegmentedControl` gained `variant="pill"` (the sign-in switch: a full pill track with the pressed segment filled ink) and `wrap` (labels wrap and segments shrink to the given width instead of pushing the page sideways). Its buttons also gained a visible focus ring.
- `PullToRefresh` gained `windowScroll`: the page scrolls itself, the component wraps the content and watches the window at its top, so a host that owns the window scroll (and restores the place) gets the pull without a scrolling box.
- `FileUpload` gained `compact`: only the choose button, no drop zone and no list, for a file action that sits in a row of buttons.
- `Avatar` dispatches `error` with the failed `src` when its picture does not load, so a host whose picture addresses expire can fetch a fresh one.

### Changed

- `Lightbox` items may be videos (`kind: 'video'`, or `type: 'video'`): they get a player with controls, zoom and the stage gestures leave them alone, the arrow keys inside drive the player, and a thumbnail is the `poster` or a muted player.

## 3.6.0

### Added

- `BackButton`: the way back from a sub-screen — a chevron and a word in one quiet button. It is a button by default, or a link with `href`; the chevron points to the reading start and flips in right-to-left text. `label` names it and is shown unless the default slot replaces the word.

## 3.5.3

A right-to-left pass over the gallery on real browsers found a switch knob outside its track and truncated lines losing their first words. Both have tests.

### Fixed

- `Switch` mirrors its knob travel in right-to-left text, so the knob stays inside the track at both ends; it used a physical `translate-x` and stuck out past the end edge.
- One-line truncated labels now carry `dir="auto"`, so the words set the direction and an opposite-direction label truncates at its end instead of losing its start. This covers the resolved-comment line in `CommentThread`, attachment and file names, week-view events, player and testimonial titles, picker and menu labels, and the other truncated text lines in the kit.
- The gallery page has an inline favicon, so loading it in a browser no longer logs a 404.

## 3.5.2

Keyboard containment, selected-state contrast and editor link handling found by the component review are fixed.

### Fixed

- `CommandPalette` keeps Tab and Escape inside the whole dialog, including an interactive footer, and joins the overlay stack so the modal underneath stays open.
- `ToggleGroup` keeps ink labels and icons on the selected accent tint in every theme instead of relying on accent text for contrast.
- `FocusTrap` focuses its host when every control is hidden rather than trying to focus an unreachable candidate.
- `RichTextEditor` escapes quotes in link addresses before inserting HTML at a collapsed caret.
- `HoverCard` keeps preview links pointer-only and out of the tab order, as documented.

## 3.5.1

Two contrast defects found by the real-browser gallery audit are fixed.

### Fixed

- Palette hex values use the faint ink role again, so they clear AA on the card surface in every theme and mode.
- Selected surfaces keep ink labels while the accent tint and edge carry the state. This covers `Select`, `SegmentedControl`, `Tabs`, `IconButton`, `NavItem`, `SidebarItem` and the gallery navigation without relying on coloured text for contrast.

## 3.5.0

The kit's states are visible without reading, and the gallery is built for finding a part instead of scanning the whole catalogue.

### Changed

- The accent role now marks selected options, active navigation and tabs, pressed segments, checked boxes, radios and switches, selected cards, and successful copy confirmations. Primary actions stay neutral; danger stays reserved for destructive actions.
- The gallery opens on the install command and Quick start. Preview settings fold into one disclosure, and Quick start is a single setup sheet with a live component specimen beside it.
- Gallery navigation searches by section, group or id, shows four siblings by default with `Show all`, and focuses search with `/` on desktop and mobile.
- Component headings use a 20px step and section introductions use 14px. Palette hex values and metadata are quieter, and the button demo links to the real component docs.

### Fixed

- The install command has a visible `Copy` / `Copied` action with an accent confirmation instead of an icon-only button.
- The gallery's `See pricing` specimen no longer points back to itself; it is now a working `Read the docs` link.

## 3.4.0

Links drawn as buttons, a text link, and two more charts. Both halves were reviewed independently, and every defect found has a test.

### Added

- `Button` and `IconButton` take `href` and become links drawn as buttons, for an action that goes somewhere ("See pricing"). `target`, `rel` and `download` pass through, and a new tab gets `rel="noopener noreferrer"` unless `rel` is given. An anchor has no `disabled`, so a disabled link loses its `href`, says `aria-disabled`, leaves the tab order and ignores clicks; a busy `Button` link does the same but keeps focus. `buttonEl` is the anchor then.
- `Link` is a text link outside `Prose`, drawn the way `Prose` draws its links, in `ink`, `soft` or `accent`, underlined always or on hover. `external` opens a new tab safely, shows an arrow and says "opens in a new tab" (`externalLabel`) to a screen reader.
- `Sparkline` is a trend the size of a word, for a stat, a table cell, a list row or a sentence. It is one image named by its label and a summary of the run ("Signups: from 12 to 18, low 9, high 20") in the locale's digits, with the words as props. A gap breaks the line, a lone value between gaps is still drawn, a flat run sits mid-height, and the area, the last-point dot and the high and low marks are optional. Without a label it is decoration and hidden. `Stat` now draws its `spark` with it, so a `null` there leaves a gap.
- `ScatterChart` puts points on two number axes, each with round ends around the data, in several series told apart by marker shape as well as colour. It is one keyboard stop that steps through the points from left to right and speaks each one ("Thesis draft, Notes: Words 1,320, Edits 21"), with guides and a tooltip on hover and focus, `select` on Enter or a click on the nearest point, and a hidden table of every point.
- The gallery's Charts section shows both, with sparklines in stats, a list and a sentence.

### Fixed

- `LineChart` and `BarChart` kept their keyboard position past the end when `labels` or `series` got shorter, so the slider said a value beyond its maximum and read out nothing. The position now moves back inside the range.
- The gallery's collapsing-title phone drew its scrollbar square across the rounded corner of the frame; the frame now clips and the box inside scrolls.

## 3.3.1

### Fixed

- `Table`'s Columns menu lists one checkbox per line. A checkbox is an inline row, and the list only spaced them vertically, so the labels ran together on one line ("Name Kind Folder").

## 3.3.0

Thirteen components and three helpers for websites as well as apps: a site's header, footer and banners, article pages, pricing and landing blocks, validated forms, and a brand's own theme held to the kit's contrast rules. Each was reviewed independently after it was built, and every defect found has a test.

### Added

- Site chrome:
  - `NavigationMenu` is a site header's navigation with dropdowns and a mega-menu, built on the WAI-ARIA disclosure pattern with arrow keys, Escape and hover intent. Below a breakpoint it folds into a drawer with the same tree.
  - `SiteFooter` holds link columns as named nav landmarks, with brand, newsletter and legal slots.
  - `AnnouncementBar` is a slim announcement region. Its tones are said in words, and a dismissal is remembered per id.
  - `CookieConsent` is a non-modal cookie banner where Reject all is as easy as Accept all. It has a dialog of per-category switches, stored decisions and `openSettings()`. It never takes focus on load, survives blocked storage, and hands focus back sensibly after a decision.
- Articles:
  - `TableOfContents` lists a page's sections in a named nav, from `items` or collected headings, with the section being read marked. A link scrolls, adds the hash and moves focus to the heading, and on a phone it folds into an "On this page" disclosure.
  - `Figure` is a picture that keeps its proportions behind a skeleton or a blurred placeholder while it loads. It loads lazily, falls back to its alt text, and can zoom into a Lightbox. `alt` is required.
  - `Footnotes` and `FootnoteRef` number notes in the order the text first mentions them, also when references come and go. A note is shared by `id` and has links back to every reference.
  - `ArticleMeta` shows author, dates, reading time and tags. A date written as `YYYY-MM-DD` is a calendar day in every time zone.
- Marketing:
  - `PricingTable` sets plans side by side with a Monthly / Yearly switch that names the yearly saving in words and never overstates it. It has an optional comparison table with spoken marks, and with `name` it becomes a radio group for a form.
  - `Testimonial` and `Testimonials` show customer quotes as `figure` / `blockquote` / `figcaption` with a spoken rating, in a grid or the kit's carousel.
  - `--ui-text-display-sm/md/lg` and `text-display-sm/md/lg` are fluid display type for marketing headings.
- Forms:
  - `ErrorSummary` is the GOV.UK error summary. Errors are listed in page order as links that focus their field. It takes focus after a failed submit, including a summary that appears only then, and never steals focus later.
  - `createForm` validates without a dependency, with the rules `required`, `minLength`, `maxLength`, `min`, `max`, `pattern`, `email` and `match`. A fixed mistake clears as it is typed. Server errors stay until the next valid submit and never lock the form. A double submit is ignored, and a valid form without a handler still posts.
- Your own theme: `checkTheme`, `themeCss` and `fixTheme`.
  - A brand's light and dark palette is held to every contrast rule the built-in themes pass, and written as `[data-theme]` CSS in all three modes.
  - Its inks can be nudged to pass while keeping their hue. A fix never adds a failure.
  - The theme tests and `checkTheme` read one list of rules, so they cannot drift.
- The gallery has Site chrome, Articles, Landing blocks and Your theme sections, and a sign-up form in Forms.

### Fixed

- `HoverCard` no longer adds a space after its trigger, and its card is a `span`, so a hover card inside a paragraph keeps the paragraph whole in server-rendered HTML.
- Field hints and errors keep their final full stop at the end in right-to-left text, and `aria-describedby` points only at the line that is shown.
- A chart's hidden table no longer has an empty header cell when `labelsHeading` is not given.
- A readable status colour for a custom palette tries the other direction when the page's fails, rather than settling on pure black or white. The built-in themes are unchanged.

## 3.2.1

Dates and times follow a new `locale` straight away.

### Fixed

- `WeekView`, `Agenda` and `Gantt` kept writing times and dates in the first language they were given after `locale` changed. Each formatted inside a plain function called from its markup, which hides the locale from Svelte, so nothing redrew. A new test switches the locale of every component that takes one and compares the result with a fresh render.

### Changed

- The gallery has a Locale switch (English, Deutsch, Русский, 日本語, العربية), and every demo that writes dates, times or numbers follows it. It used to take the browser's language, which put Russian dates into English copy.

## 3.2.0

Twenty components for the kinds of apps the kit could not yet build: scheduling, documents, shops, sign-in and teams, and phones. Two existing parts gain features, and two small direction fixes come along.

### Added

- Scheduling:
  - `Agenda` lists events by day. Today is named in words, empty days show on request, tones have words, and a click or Enter dispatches `select`.
  - `SlotPicker` is a radio group of free times by day. The arrows move and choose, following the reading direction across days. Taken slots are skipped and named, and `name` sends the choice with a form.
  - `WeekView` lays out a day or a week by time. Events are dragged in time and across days and resized from the bottom edge, snapped to `step`. The same moves work from the keyboard and are announced, and `change` carries `{ id, start, end }`. Overlapping events stand side by side, and a line marks the current time.
  - `Gantt` draws tasks as bars over days or weeks, with progress and a today line. Task names stay in view while the range scrolls inside its box. The bars are one keyboard stop, and `editable` adds drag and keyboard moves.
- Documents:
  - `MarkdownEditor` is a Markdown field with a formatting toolbar. It continues lists, indents them with Tab, keeps edits undoable, and can show a Preview tab through a host `render(markdown)`. The host sanitizes the preview.
  - `RichTextEditor` is a small contenteditable field: bold, italic, code, links, two heading levels, lists and quotes. Every value in and out is cleaned to those tags, and links keep only http, https and mailto addresses. Clean stored HTML again on the server.
  - `CommentThread` shows comments with one level of replies, resolve and reopen, and mod+Enter to send. Resolved threads fold and are announced.
  - `DiffView` is a line diff, unified or split, with line numbers. The +/- marks are spoken as "added" and "removed", and unchanged runs fold behind a button.
- Shop:
  - `Price` formats an amount in the locale's currency format. A sale strikes the old price, shows the discount, and says "now" and "was" to a screen reader.
  - `ProductCard` holds a picture, a name, a price, a rating and actions, vertical or horizontal. It has one stretched link, and its buttons stay buttons.
  - `MaskedField` takes pattern masks (`9`, `a`, `*`) that keep the caret through typing, deleting and pasting, and sends the raw characters. It also has a `currency` mode for amounts.
  - `QuantityStepper` is a compact "− 1 +" spinbutton for carts.
  - `VariantPicker` offers colour swatches or size chips as a radio group. Sold-out options are announced and cannot be chosen.
- Sign-in and people:
  - `PasswordField` has a show button that keeps focus and the caret in the field. It adds a four-step strength meter with words, from a host `score` or a built-in hint, and a `requirements` checklist said as met or not met.
  - `AvatarGroup` overlaps avatars from the start side and mirrors in right-to-left text. The group has one name, and "+N" opens a list of the rest with their status in words.
  - `NotificationCenter` puts the unread count in the bell's name. It groups items as New and Earlier, marks one or all as read, moves through the list with the arrows, and announces new unread items once.
  - `Tour` dims the page with a cut-out around the target and places a card beside it, mirrored in right-to-left text. Each step's card takes focus. The cut-out follows scrolling and resizing, Escape skips, and focus returns when the tour ends.
- Phone:
  - `SwipeRow` reveals actions behind a list row with a swipe either way, mirrored in right-to-left text. A full swipe runs the outer action, and every action is also in a "More actions" menu.
  - `PullToRefresh` refreshes on a touch pull with a spinner, `aria-busy` and announcements. The host drives it with `refreshing` or a promise from `onRefresh`, and `refresh()` serves a button.
  - `CollapsingHeader` is a large title that gives way to a compact sticky bar as the page scrolls, with notch insets.
- `Table`:
  - Column filters: `filter: 'text' | 'select'`, `filters` and `manualFilter`. Active filters show as chips with "Clear filters", and the row count is announced.
  - Row grouping: `groupBy`, `groupLabel` and `collapsedGroups`. Groups fold, a group checkbox selects its rows, and grouping works with `virtual`.
- The gallery has Scheduling, Editors, Shop and Sign-in and people sections, and more Mobile and Table demos.

### Fixed

- `Stat` keeps the sign of its change in front in right-to-left text. "+6%" has no letters, so the page's direction moved the plus to the end.
- `RelativeTime` takes its direction from its own words, so "3 hours ago" stays whole in a right-to-left page.

## 3.1.0

Charts: four components for dashboards and reports, drawn in SVG with no new dependency.

### Added

- `LineChart`: a few series over shared labels, with gaps for missing values and an optional `area`. Each series has a marker shape as well as a colour.
- `BarChart`: bars side by side or `stacked`, vertical or horizontal, positive and negative.
- `DonutChart`: parts of a whole, with the total in the middle and the part in focus in its place.
- `Heatmap`: values over two labelled axes as shades of one colour.
- Each chart is one keyboard stop. `LineChart`, `BarChart` and `DonutChart` speak like a slider: the arrows step through the points and the values there are read out and shown in a tooltip. `Heatmap` is a WAI-ARIA grid. A visually hidden table holds every number, and Enter or a click dispatches `select`.
- `--ui-chart-1` to `--ui-chart-6`: the series colours, in every theme, taken from the readable status colours so each clears 4.5:1 on the page and on a card. The preset names them `chart-1` to `chart-6`.
- The gallery has a Charts section.

## 3.0.3

The page also stays still when an overlay closes.

### Fixed

- Closing a `Lightbox`, `Modal`, `Drawer`, `BottomSheet` or `CommandPalette` no longer nudges it sideways while it fades out. The scroll lock let go the moment `open` turned false, so the scrollbar came back during the exit and the fixed overlay narrowed by its width; a centred picture moved half of it to the left. The lock now holds until the overlay has left the page, through a `scrollLock` action on its outermost element.

## 3.0.2

A maintenance release: the page no longer jumps when an overlay opens, and the repository moves to a current, audit-clean toolchain while keeping Svelte 4 fully tested.

### Fixed

- Opening a `Lightbox`, `Modal`, `Drawer`, `BottomSheet` or `CommandPalette` no longer shifts the page sideways. The scroll lock hid the scrollbar and the page grew by its width; the 6px scrollbar `base.css` draws takes space even on a Mac, so the jump showed everywhere. The body is now padded by the scrollbar's width, on the side it was on, while the page is locked.

### Changed

- The repository develops on Svelte 5, Vite 8 and Vitest 5, and `npm audit` reports nothing. Svelte 4 is still supported: CI runs the whole test suite and compiles every component on Svelte 4 as well as on Svelte 5. Nothing changes for an app on either.
- The `Drawer` and `BottomSheet` panel is a `div` with `role="dialog"`, as in `Modal` and `Lightbox`, rather than a `section`; Svelte 5 flags a dialog role on a `section`. A stylesheet that selected the panel as `section` needs the role instead.

## 3.0.1

A review release: five independent reviews of 3.0.0 (overlays, forms, data and layout, the package as a consumer meets it, the gallery in a browser), and every confirmed defect fixed. The overlay and form fixes have tests checked to fail on 3.0.0; the data and layout fixes have tests that were not run against 3.0.0; the `Stepper` gap and the scrollbar clearance are layout that jsdom cannot measure and were checked in the gallery in a browser.

### Fixed

- **Layers inside layers.** Escape in a `Select`, `Combobox`, `Menu` or `Menubar` inside a `Modal`, `Drawer`, `BottomSheet`, `Popover` or `Lightbox` closed the dialog too; an overlay now leaves an Escape that something inside it already took. A `HoverCard` in a dialog closes alone, as its comment always said. A `ContextMenu` or other moved panel opened inside a `Popover` counts as inside it, so its items can be chosen.
- **Focus.** `Modal`, `Drawer` and `BottomSheet` let Tab walk out when the last control was a roving item at `tabindex="-1"` (tabs, a calendar, a tree); the traps share one selector with `FocusTrap` now. `Drawer` and `BottomSheet` give focus back to the opener when they are unmounted while open. The `Tooltip` component shows on keyboard focus of the element it wraps.
- **Menu.** Checked items were skipped by the arrows; ArrowDown on the trigger opens on the first item and ArrowUp on the last, as the header promised.
- **Ids.** `Slider`, `FormField`, `FontPicker` and `FileUpload` gave every instance the same id, so a second slider's label pointed at the first and two font pickers acted as one radio group.
- **Forms.** `NumberField` and `TimePicker` sent the text they show (`1,234,567`, `9:30 PM`) instead of the value; a hidden input sends the value now. A disabled `PinInput` no longer submits. A disabled `TagInput` or `MultiSelect` can no longer lose values through its chips. Enter that confirms an IME composition no longer adds a half-typed tag in `TagInput` or picks a time in `TimePicker`. `RangeSlider` keeps both values inside `min`/`max` with `minDistance`, and two thumbs at the maximum stay reachable by pointer. `MultiSelect` options answer a click, so a screen reader's virtual click works. `FieldControl` drops its explicit `textbox`/`combobox` roles, so number, search and multiple-select fields keep their native ones.
- **Keys.** `ColorPicker` swatch arrows follow the reading direction. `DatePicker` moves by year with Shift+PageUp/PageDown, as `Calendar` does.
- **Data and layout.** `Carousel` keeps its dots and buttons in right-to-left text with several slides in view. A horizontal `SortableList` drags the right way in right-to-left text. `AudioPlayer` and `VideoPlayer` show their error when every `<source>` fails. `Table` keeps a checked row checked after a sort when rows have no `rowKey`, and its header example uses the `cell` slot. `formatRelative` rounds the same way both sides of now and says "in 1 hour" rather than "in 60 minutes"; `RelativeTime` refreshes when its text would change rather than once an hour. `Pagination` shows a page number where an ellipsis would stand for one page.
- **Seen in the browser.** A `KanbanBoard` card moved by keyboard into another column is scrolled into view on a narrow board. Horizontal `Stepper` labels keep a gap between steps at tablet width. Popovers, pickers and menus keep clear of a classic scrollbar (they measured the window with it). The `Lightbox` counter reads in order in right-to-left text.
- **Types.** Events dispatched from markup or under a computed name are declared (`Chip` `remove`, `CopyButton` `copy`, `Tabs` `close`, the players' events and more), so `event.detail` compiles. Toast ids are strings and `toast({ id })` is accepted. The preset is typed as a Tailwind `Config`.
- **Theme tokens.** The derived colours (`--ui-line-strong`, `--ui-line-control`, `--ui-focus`, `--ui-selection`) follow a `data-theme` or `data-mode` set below `<html>`.

### Changed

- `Checkbox` takes `name`, `value` and `required` and passes other attributes to its input; a click clears `indeterminate` (bindable) and the box fills while mixed.
- Closable `Tabs`: Delete on a tab closes it; the cross is for the pointer only, so the tab list holds only tabs.
- `TextField`, `TextArea` and `SelectField` mark a required field with an asterisk, as the other fields do.
- The package no longer ships `docs/preview.png` and `docs/screenshots`; the docs list the full `styles.css` contents (fonts, tokens, themes, base, profiles) and every public export.

## 3.0.0

### Added

- `AudioPlayer` and `VideoPlayer`: players drawn in the theme instead of the browser's controls, on one shared control bar. Play with a name that follows the state, a seek bar read as "1:23 of 4:56" with the buffered part behind it, time, mute and volume, a speed menu, and for video captions (WebVTT text tracks in the kit's face), picture in picture, full screen (the video's own on iOS), a large first play over the poster, a named loading spinner and an error alert. Both are named regions that answer the shortcuts people know from video sites. A `--ui-media` token (`bg-media`) is the black behind a video's picture. The gallery's sample clip, tones and captions are generated for it, original content.
- Motion: three curves and an exit duration in `tokens.css` (`--ui-ease-out`, `--ui-ease-in`, `--ui-ease-in-out`, `--ui-duration-exit`), their preset names, and `@monos/ui/motion` with `pop`, `rise`, `fade`, `sheet`, `collapse`, `listFlip`, `disclosure` and `createIndicator`. Menus, popovers, lists, the context menu, the hover card and the tooltip grow from their trigger; modals, alerts and the palette rise over a fading backdrop; drawers and the sheet slide from their edge and leave the same way; accordions and tree branches unfold; the current tab and segment glide; toasts, tags and chips make room. Every overlay animates its exit. Reduced motion turns all of it into plain state changes.
- A Motion section in the gallery draws the curves and plays each kind of motion.
- `CommandPalette`: one place to find and run anything, with loose matching, groups, shortcuts drawn per platform and a page-wide hotkey.
- `ContextMenu`: a menu at the pointer from a right click, a long press or Shift+F10, with submenus that cascade on a wide screen and drill in on a phone.
- `TreeView`: a WAI-ARIA tree with one tab stop, typeahead and indent guides.
- `SplitPane`: a resizable window splitter that collapses, resets on a double click and stacks below a width.
- `NumberField`, `Calendar`, `DateRangePicker` and `TimePicker` for numbers, days, spans and times typed the way people type them.
- `Toggle`, `ToggleGroup` and `Toolbar` for editor controls with a single tab stop.
- `CodeBlock`, `CopyButton` (and `copyText`), `ScrollArea` and `HoverCard`.
- `PinInput`, `ColorPicker`, `Timeline`, `Stat`, `Rating`, `Carousel`, `VisuallyHidden`, `LiveRegion` and `VirtualList`.
- The Tailwind preset has a `touch:` variant (`@media (pointer: coarse)`, registered with a plugin so `max-*` variants keep working). A tablet is touch at any width, so the kit's controls take 44px under a finger, not only under 640px.
- The preset names the motion curves `ease-ui-out`, `ease-ui-in` and `ease-ui-in-out` and a `duration-exit`; Tailwind's own `ease-*` and default curve are left to the host.
- `Popover` slides back inside the window when its panel is wider than the room beside the trigger, and takes `width="xl"` and `width="auto"`.
- Gallery sections for dates, editor tools, the command palette, the tree, a workspace that puts the panes, tree and menu together, and the further parts.
- `InlineEdit`: text that turns into a field where it stands; F2, Enter or a click opens it, Enter saves, Escape restores, leaving saves unless `validate` or `required` refuses.
- `MentionTextarea`: a textarea that completes `[[note links]]`, `#tags` and `@people` from the host's `suggest(kind, query)`, sync or async, with an active descendant and an announced count.
- `Lightbox`: a modal full-screen viewer for pictures with arrow keys, zoom, pan, pinch, swipe, captions and thumbnails.
- `AttachmentCard`: one attached file with a kind icon or preview, a size formatted per locale, upload progress, an error state, download and remove; the name is shortened in the middle so its extension stays.
- `SortableList` and `KanbanBoard`: reordering by pointer (a finger included) and by keyboard (pick up, move, drop, cancel), every step announced in words the host can replace. The drag logic is shared in `src/sortable.js`, which is internal.
- `Menubar`: an application menu bar with one tab stop, arrows that carry the open menu, typeahead, submenus and an F10 or Alt focus key; it folds into one button on a phone.
- `ShortcutsDialog` and a shortcut registry: `createShortcuts()` and the `shortcuts` action, exported from `@monos/ui`. A shortcut declared once runs its key, appears in the help dialog, and warns in development when it shares keys with another in the same scope.
- `RangeSlider` (two thumbs on two real range inputs), `Meter` (a level with low, high and optimum bands, `role="meter"`) and `RelativeTime` (a self-refreshing "2 minutes ago" in a `<time>` element), with `formatRelative` exported for text outside it.
- Native forms: `Select`, `Combobox`, `MultiSelect`, `DatePicker`, `DateRangePicker` (`startName`/`endName`), `ColorPicker`, `Rating`, `TagInput`, `Switch` (`formValue`, sent only when on) and `RangeSlider` take `name` and render hidden inputs, so their values reach a native form or a SvelteKit form action; `Slider` passes `name` to its range input.
- `Table`: `resizable` columns with WAI-ARIA window splitters (drag, arrows, Enter or a double click to reset) and a bindable `widths`; `hiddenColumns` (bindable) and a `columnsMenu`; `virtual` rows with `rowHeight`, `height` and `overscan` that keep `aria-rowcount` and `aria-rowindex`; `resize` and `columns` events. An `InlineEdit` in the `cell` slot makes a cell editable.
- `data-mode="system"` follows the operating system's light or dark setting through `prefers-color-scheme`, with no script in the host.
- TypeScript declarations in `types/`: generated for every component by `npm run build:types` (prop types from defaults, literal unions from the header comment), hand-written for the JavaScript modules. `package.json` has `types` and a `types` condition first in every `exports` entry. `tests/types.test.js` fails when the committed declarations drift and compiles a strict consumer file against them.
- Right-to-left text: components write logical sides (`ms`/`me`, `ps`/`pe`, `start`/`end`, `border-s`/`border-e`, `text-start`/`text-end`), Left and Right follow the reading direction in every arrow-key widget, submenus open to the left, directional chevrons mirror, and the carousel, split pane, table resize, lightbox swipe and scroll fades turn their geometry around. A portaled panel keeps the direction of where it was written. Code, PIN boxes, the media timeline, the colour field and shortcut keys stay left to right. `tests/rtl.test.js` fails on a physical side class outside a short allow-list.
- Svelte 5: the peer range is `^4.0.0 || ^5.0.0`. The components run in legacy mode inside a Svelte 5 app, runes included; CI compiles every component with Svelte 5 and fails on any non-accessibility warning.
- CI audits the built gallery in Chromium, Firefox and WebKit (Playwright 1.49.1 and axe-core 4.10.2, installed only in the workflow): no page or console error, no sideways scroll from 320 to 1920px in both directions, no axe violation in any theme and mode, and a picture of every section kept as the `gallery-pictures` artifact. Pixels are not compared, because text renders differently on each system.
- The test setup refuses `focus()` inside `.invisible`, `.hidden` or `[hidden]`, as a browser does.
- The gallery has a Direction switch (LTR or RTL) and sections for editing in place and mentions, pictures and attachments, ordering and the board, and the menu bar and shortcuts; the table section adds a two-thousand-row table with resizable, hideable columns and editable names.

### Changed

- **Buttons have a visible rank.** `primary` is now an ink fill with canvas text and `danger` a danger fill; `secondary` is framed with `--ui-line-control`; `text` and `quiet` stay words and gain a hover and press plate. Words alone made the main action, a secondary one and a passing link look alike, and people reported missing them. Filled buttons keep their fill on hover (a halo) and press (98%), so their text stays above AA. `IconButton`'s outline reads the control edge too.
- `Tabs`, `Combobox` and `MultiSelect` computed their state classes in a plain function, so the current tab's weight and the keyboard-highlighted option did not move on screen (only in ARIA). They follow the state now.
- Drawer, BottomSheet and Toaster drop their own keyframes for the shared motion.
- Third review pass: Escape closes only the topmost overlay (one shared order for Modal, Drawer, BottomSheet and Popover) while Tab stays in the topmost dialog; `DatePicker` can leave the chosen month again; `NumberField` no longer multiplies a German or French value by a thousand on focus and reads the locale's digits; `TimePicker` no longer reads a Malay or Albanian morning as evening; the Accordion close animation is visible; `TagInput` no longer pulls focus back when it commits on blur; `Popover` closes when Tab leaves it; calendar days announce the real selection (`aria-pressed`, start, end, in range) and keep their tab stop in the month on screen; `Button` stays focusable while busy; `Carousel` puts its controls first in the tab order and no longer sticks after an interrupted scroll; the colour panel gives each axis its own real slider for touch screen readers; filled buttons, swatches, timeline dots keep their meaning in high contrast; `HoverCard` is described from the start; key caps can be renamed (`keyLabels`); the scrim is a token, `--ui-scrim`.
- `ColorPicker` draws its own colour panel in the theme (a saturation and brightness square, a hue strip, a hex field, an eyedropper where available) instead of the browser's unstyled dialog.
- Every palette has its own `info` colour, taken from the palette itself (Gruvbox aqua, GitHub purple, Dracula purple, Nord nord15, Solarized violet, Catppuccin mauve); it was the accent in all twelve, so an info notice looked like the accent. A test keeps the five signals apart.
- `Timeline` draws one unbroken line from the first dot to the last; it used to stop short of each next entry.
- `Slider`'s thumb ring read an undefined `--ui-canvas`; it reads `--ui-bg`.
- Menus opened from the keyboard (`ContextMenu`, `Menubar`) focused their first item while the panel was still invisible for measuring, so in a real browser focus stayed on the trigger. The item is focused once the panel is visible.
- `InlineEdit` closed itself on a real mouse click in Chrome: the blur of the read button, swapped out for the field, was taken as focus leaving the edit.
- `Table` column widths did not redraw after `widths` changed (the width came from a plain template function); sortable header labels were not uppercase like the rest of the header; the last column's resize handle stuck out 6px past the table.
- The gallery's attachments and media sections scrolled sideways on a 320px screen.
- Second review round: one page-wide scroll lock shared by Modal, Drawer, BottomSheet and the palette, so closing one overlay no longer frees the page while another is open; `Carousel` stops at the last position that can reach the edge when several slides are in view; `VirtualList` keeps a focused row in the page and names its scroll region; context-menu rows under a heading are a named group, disabled rows stay reachable and a submenu is named by `aria-controls`; `ColorPicker` opens the colour dialog from a button instead of a radio; `Popover` grows from the side it really opens on, also when opened through `bind:open`; calendar days are 44px under a finger.
- Review fixes across the new parts: the calendar grids keep one tab stop after a month change and let the arrows pass a disabled day (`DatePicker` too); `DateRangePicker` returns focus to its field and names it with the chosen range (`DatePicker` too); `PinInput` no longer pulls focus back (a keyboard trap) and keeps every digit of an autofilled code; `Carousel` scrolls when `current` is set from outside and keeps its end buttons focusable; `TagInput` keeps its suggestions reachable by Tab and puts focus back after a chip is removed; `NumberField` reads grouping, keeps a finer `min`, starts arrows from the typed text, cannot leave a repeat running and steps on a screen reader's click; `TimePicker` reads the locale's day periods and digits; Escape in the palette, a menu or a time list no longer closes the dialog under it; `Toolbar` skips disabled and hidden controls; `ScrollArea` notices content that arrives later; `CodeBlock` copies and draws highlighted `html` whole; `CopyButton` keeps focus and announces from outside the button; `HoverCard` describes its trigger; `SplitPane` names the pane it controls; the tooltip leaves with a fade.

### Upgrade notes

No prop or event was removed or renamed, but some defaults and looks changed, and a host that styled the kit's DOM or relied on its classes should look:

- **DOM:** the `Tabs` label sits in a `<span>`, and the pill and `SegmentedControl` draw the chosen plate on an `aria-hidden` marker span instead of the button; `TagInput` wraps each chip in a span; the `FileUpload` native input is now a sibling of the drop zone; an `Accordion` panel's padding moved to an inner `<div>`.
- **Removed CSS hooks:** `.ui-drawer`, `--ui-drawer-from`, `.ui-toast` and the BottomSheet entrance keyframes.
- **Locale:** `DatePicker` formats in the browser's language unless `locale` is set, like the new date components; pass `locale="en-US"` to keep the old output.
- **Removed before release:** `VirtualList` lost its `role`/`itemRole` props: it is always a list (a choice with selection belongs to Select or Combobox). `HoverCard` names its side `placement`, as `Popover` does.
- **Content glob:** the kit keeps class names in `.js` files too, so a host's Tailwind `content` should read `./node_modules/@monos/ui/src/**/*.{svelte,js}`.
- **Busy buttons:** `Button` with `loading` is `aria-disabled`, not `disabled`, so it keeps focus; a host that styled `:disabled` for the busy state should style `[aria-busy="true"]`.
- **Names and states:** the `DatePicker` and `DateRangePicker` triggers are named by the label and the value together; calendar days outside `min`/`max` are `aria-disabled` rather than `disabled`; `TagInput`'s textbox no longer carries `aria-expanded`/`aria-autocomplete`.
- **Palette:** `--ui-info` changed in every theme (see above); a host that relied on info matching the accent should use `--ui-accent`.
- **Look:** `Button`'s default `primary` is now filled, so a screen that used several default buttons in a row should make one the main action and the others `secondary` or `text`; control edges read `--ui-line-control` and focus turns full ink at 2px; Solarized `ink` is a step stronger in both modes; `Popover` may shift its panel with the CSS `translate` property (an inline `style`) to stay inside the window, and takes `width="xl"` and `width="auto"`.
- **Preset:** it now includes a plugin (for `touch:`), so `tailwindcss/plugin` must resolve in the host, which it does wherever `tailwindcss` is installed.
- A focused field turns its edge full ink and 2px thick; the change from the resting edge is in colour and weight, not a shade of the same grey.
- Windows high contrast (forced colours) keeps every state: checked checkboxes and radios, the on switch, progress fills, pressed toggles and segments, the selected day, tree row, option and tab, the active palette row and the focused menu item all name a system colour instead of a fill that the mode removes.
- `FileUpload` keeps its native input beside the drop zone, not inside its `role="button"`; `TagInput` no longer puts combobox attributes on a plain textbox; the `Tabs` panel shows the focus ring it can receive; a `MindMap` node draws a focus ring apart from its selected stroke; `CodeBlock` becomes a named, focusable region while it scrolls; `Carousel` dots are 24px targets.
- Contrast, measured for every theme and mode: a control's edge (field underline and frame, checkbox, radio, switch track, toggle group, segmented control, filter chip) reads the new `--ui-line-control` / `border-line-control`, which clears 3:1 on the page and a card (WCAG 1.4.11). Cards, dividers and tables keep the hairline. A pressed toggle has an inner edge, and the off switch has an ink-soft thumb, so a state never rests on a fill alone.
- Status words (`--ui-*-text`) clear AA on `--ui-surface-2` as well, and Solarized's ink is a step stronger in both modes so text on a pressed surface clears AA.
- Icons that are the only sign of a control or its state (accordion and select chevrons, tree disclosure, number steppers, the custom colour swatch) are drawn in `ink-soft`, 3:1 or better everywhere. `Avatar` initials are full ink.
- `Calendar` and `DateRangePicker` say a marked day aloud through `markLabel`; `HoverCard` no longer calls itself a tooltip, because it may hold links.
- Every control that grew to 44px on a phone (`max-sm:`) now does so on any touch screen too, a tablet included. Under a mouse or a trackpad the sizes are unchanged at every width. `DatePicker` keeps its own sizes for screens under 380px.
- `fieldControlClass` gives a native field the same 44px height under a finger.
- Vitest resolves Svelte with the `browser` condition, so `onMount` runs in tests as it does in a page.
- **Logical sides:** the kit's DOM now carries `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*` and `text-start` where it had `pl-*`, `pr-*`, `ml-*`, `mr-*`, `left-*`, `right-*` and `text-left`. A host override that targeted the physical classes inside the kit should target the logical ones. `SidebarItem` and `TreeView` indent with an inline `padding-inline-start` instead of a left padding.
- **Popover position:** the panel is kept inside the window with the CSS `translate` property instead of an inline margin, so a host rule that sets `translate` on the panel is overridden while it is shifted.
- **Hidden inputs:** with `name` set, the listed form components render `<input type="hidden">` elements inside their root, one per value for `MultiSelect` and `TagInput`. A host that already mirrored the value into its own hidden input should drop one of the two, or the form sends the value twice.
- **Table separators:** a resizable header's separator always reports `aria-valuenow`, the stored width or else the drawn one, also before the first resize.

## 2.1.0

### Added

- `ChatPanel`, `ChatMessage` and `ChatComposer` provide token-based conversation structure while leaving wording, content and send behaviour to the host.
- A chat section in the gallery shows the components together at desktop and phone widths.
- `@monos/ui/chat` imports the three conversation components without importing the full public component surface.

## 2.0.0

- The kit's faces are now Medeo (SIL OFL 1.1, Latin and Cyrillic): `mono` is
  Medeo Mono, `sans` is Medeo Sans, and the old `serif` face is gone in favour
  of `pixel`, Medeo Pixel, a display face. JetBrains Mono, Inter and Source
  Serif 4 no longer ship, which also trims the package.
- Migration: a host that stored `data-font="serif"` must map it to `mono` or
  `sans` (or `pixel`); a host that named `'JetBrains Mono'` or `'Inter'` in
  its own CSS should name `'Medeo Mono'` or `'Medeo Sans'`.

## 1.5.3

- `FieldControl` renders a real `<input>`, `<textarea>` or `<select>` instead of
  one `<svelte:element>`, so Svelte's development runtime no longer prints the
  self-closing warning for every text field. The props, events and classes are
  the same.
- `FocusTrap` skips `tabindex="-1"` buttons, inputs, links, selects and
  textareas: they cannot be reached with Tab, so they are no longer the first or
  last stop that Tab wraps around.

## 1.5.2

- Gallery: the top bar has a fixed 48px height and the phone section picker
  tucks 2px under it, so no strip of the page shows between them while
  scrolling.

## 1.5.1

- `FontPicker` cards shrink to the screen: the one-column grid is
  `minmax(0, 1fr)` and each card is `min-w-0`, so a long sample line no longer
  widens the page on a phone. The gallery's phone frame shrinks the same way at
  320px.

## 1.5.0

- Typefaces: JetBrains Mono (the default), Inter and Source Serif 4, each as
  variable woff2 with Latin and Cyrillic (`styles/fonts.css`, imported by
  `styles.css`; the licences sit beside the files). `data-font="mono | sans |
serif"` on the root sets `--ui-font`. `fonts`, `fontNames` and `DEFAULT_FONT`
  describe them (`@monos/ui/fonts`).
- `FontPicker`: a radio group of cards, each set in its own face. `apply` writes
  `data-font` for the host; `options` takes a host's own faces.
- The mobile profile is split into `iphone` and `android` (the `mobile` token
  block stays as an alias of `iphone`). iOS centres the title over a 44px bar
  with small tab labels; Android left-aligns it over a 56px bar, marks the
  current tab with a pill and squares the `Fab`.
- `MindMap` measures its boxes with the face the page uses, and again when
  `data-font` changes.
- The gallery remembers the theme, mode, font and profile across a reload, has
  a font switch in the header and a font picker in Type, and an iPhone or
  Android switch on the mobile parts.

## 1.4.0

- Device profiles: desktop, laptop, tablet, mobile and watch. Put
  `data-profile` on an app root and the bar height and touch target follow the
  device (`styles/profiles.css`, imported by `styles.css`). `profiles` and
  `profileNames` describe each one (`@monos/ui/profiles`).
- `DeviceFrame` shows a layout at the real screen size of a profile, scaled to
  fit, with the safe-area insets of that device.
- `TopBar` and `BottomNav` mark their subtitle, actions and tab labels
  `ui-wide-only`; the watch profile hides them. A `BottomNav` item keeps its
  `aria-label` either way.
- `SegmentedControl` options no longer wrap their labels.
- The gallery has a sticky section index with the current section marked, a
  sticky section picker on a phone, and a Devices part with a profile switcher.

## 1.3.1

- `Button` drops its own `px-*` and `justify-center` when the host passes a
  `p-`, `px-` or `justify-` class. Tailwind orders those by value, so `px-0` and
  `justify-start` used to lose to the kit's defaults.

## 1.3.0

- `MindMap`: a tree of `{ id, label, children }` drawn in SVG, laid out to the
  right or on both sides of the root. Branches fold, the background pans,
  Ctrl or Cmd with the wheel zooms, and arrow keys move through the nodes as a
  WAI-ARIA tree. No new dependency.
- `layoutMindMap` and `measureLabel` are exported for hosts that draw their
  own map.
- The gallery has a Mind map section.

## 1.2.1

- `Button` label wrapper fills the button and inherits its `justify-content`,
  so `justify-between` and `justify-start` on a button spread or align its
  children again. They had collapsed into one group since 1.1.20.

## 1.2.0

- Mobile set for a phone app: `TopBar`, `BottomNav`, `BottomSheet`, `ListRow`
  and `Fab`. Each pads itself with the safe-area insets and keeps targets at
  44px.
- Tokens `--ui-safe-top`, `--ui-safe-right`, `--ui-safe-bottom`,
  `--ui-safe-left` and `--ui-bar-height`; the Tailwind preset adds `h-bar` and
  `min-h-touch`.
- The gallery reads in seven numbered parts (foundations, inputs, content,
  layout and navigation, overlays and feedback, utilities, mobile) with a
  grouped section index, and has a Mobile section with a phone frame.

## 1.1.18

- `FilterChip` is a selectable chip: `aria-pressed`, active border, optional
  `element` binding for measurement.

## 1.1.17

- `FieldControl` takes `bare`, so a host with its own field classes can still
  use the component and its `inputEl`.

## 1.1.16

- `FieldControl` exposes `inputEl`, so an inline editor can focus and select the
  native field after mount.

## 1.1.15

- `Menu` items take `checked`; they render as `menuitemradio`, carry
  `aria-checked` and show a check mark.

## 1.1.14

- `SearchField` takes `clearable`. A compact field that has its own close button
  can hide the built-in clear button.

## 1.1.13

- `Tabs` takes `closable`, `closeLabel` and a `bare` variant; items take
  `testid`, `closeTestid` and `class`.

## 1.1.12

- `FieldControl` keeps its `value` in step on `change` too, not only on `input`.
  A native select bound to a store updates the store before its change handler.

## 1.1.11

- `SearchField` takes `clearOnEscape`. A command palette can close on Escape
  instead of clearing its query first.

## 1.1.10

- `Menu` takes a bindable `open`; items take `iconProps` and `class`.
- A product menu can keep its state, its filled icons and its mobile-only rows.

## 1.1.9

- `Menu` items take `href` and `testid`; the list takes `menuTestid`. A product
  menu keeps its links and its existing test hooks.

## 1.1.8

- `Card` takes `bare`, so a product that already paints its own note card can
  still use the kit surface for structure and events.

## 1.1.7

- `Card` forwards click, context-menu and drag events, so a product's existing
  card can become the kit surface without a wrapper.

## 1.1.6

- `SidebarSection` takes `toggleTestid` and `bodyTestid`, so a host can keep its
  existing collapse hooks while using the section.

## 1.1.5

- `Sidebar` takes `scroll` and `bordered`, and forwards a context-menu event from
  its scroll body. A host can keep its own scroll, resize border and background
  menu while using the shell.

## 1.1.4

- `SidebarItem` takes `style` and forwards context-menu, keyboard and drag
  events, so a product's existing tree row keeps its drag-and-drop and colour.

## 1.1.3

- `TagInput` suggestions show the same `prefix` as the chosen tags and are
  ordinary buttons, so a product keeps its `#tag` labels in the suggestions.

## 1.1.2

- `TagInput` takes `ariaLabel`, `testid`, `suggestionsTestid`, `prefix`,
  `commitOnBlur`, and `removeLabel` can be a function of the tag. This lets a
  product keep its "Remove tag alpha" labels and `#` prefixes.
- 68 tests.

## 1.1.1

- `Select` `sm` is 28px, like the other small controls.
- `SearchField` uses the same 28/36/44 scale; `md` is 36px, not 40px.
- `SegmentedControl` has a fixed outer height, `full` and `lg`; its `sm` and `md`
  now line up with `Select` and the fields.
- The control scale is documented in `docs/tokens.md`; 67 tests.

## 1.1.0

- `Sidebar`, `SidebarSection` and `SidebarItem` give a product shell a generic
  surface, a collapsible group and a navigation row with depth.
- `TagInput` adds a controlled tag field with suggestions and keyboard
  add/remove.
- 66 tests.

## 1.0.7

- `@monos/ui/field` exposes `fieldControlClass` without importing the Svelte
  components, so a host's Node-side helpers and tests can use it.

## 1.0.6

- `FieldControl` and `fieldControlClass` give a native input, select or textarea
  the same height, underline and focus as the labelled fields.
- 63 tests.

## 1.0.5

- `Modal` keeps a stack of open dialogs: only the top one answers Escape and
  holds Tab, and a child dialog returns focus to the panel under it.
- A control inside a dialog that autofocuses keeps focus; the panel is the
  fallback.
- `Modal` takes `widthClass`, `titleClass` and `descriptionClass` so a host can
  keep its own dialog face without copying the panel.
- 62 tests.

## 1.0.4

- `IconButton` takes `bare` for a host that owns the row size and variant.
- `SearchField` exposes `inputEl` and a `trailing` slot, so a product can put a
  save action inside the field without replacing it.
- 62 tests.

## 1.0.3

- Added ESLint and Prettier gates for JavaScript and Svelte; CI now runs `lint` and `format:check`.
- Split the gallery into one component per section under `gallery/sections/`; `App.svelte` keeps the shell, theme state and header.
- Fixed a duplicate `Breadcrumbs` import and kept `Table`'s `aria-sort` reactive after extracting its helper.

## 1.0.2

- Code hygiene: exports sorted, unused bindings and test imports removed, the gallery's section list defined once, the enabled-index wrap simplified.
- `Portal` now survives a change of target correctly and cannot re-attach itself after destroy.
- No public API change.

## 1.0.1

- The indeterminate `Progress` bar now has two offset segments, so it never shows an empty track at a bad animation frame.
- On a phone, the gallery's section index is a collapsed "Jump to a section" disclosure instead of a five-line wall.
- `NavItem` labels stay left-aligned inside the button; the separator demo no longer creates horizontal overflow.

## 1.0.0

- Layout primitives: `Container`, `Stack`, `Grid`, `Section`, `Separator`.
- Navigation: `Stepper`, `NavItem`.
- Data: `List`, `DescriptionList`.
- Utilities: `Portal`, `FocusTrap`.
- 53 primitives; 61 tests; the gallery has Layout, Data, Utilities and the final navigation controls.

## 0.6.0

- Status **words** now use generated AA text roles (`--ui-*-text`); status dots and fills keep the vivid signal.
- Every theme/mode passes AA for badge words, destructive labels and field errors on the page and on a card.
- Smaller polish: mobile chip remove targets, status-dot sizes per avatar size, vertical radio group on a phone, no horizontal overflow at 320px.

## 0.5.1

- `Tabs` no longer shows a stray vertical scrollbar. The line variant draws its active underline inside the tab, and the scroll container hides the vertical axis.

## 0.5.0

- `Breadcrumbs`, `PageHeader`, `Pagination`, `Drawer` and `Prose`.
- 42 primitives; 49 tests; the gallery has a Navigation and content section.

## 0.4.0

- `Combobox`, `MultiSelect`, `DatePicker`, `Slider`, `FileUpload`, `Fieldset` and `FormField`.
- The form layer is controlled and labelled: bindable values, real listboxes, a drawn calendar and a native range.
- 37 primitives; 44 tests; the gallery has a Form controls section.

## 0.3.0

- `Tabs`, `Accordion`, `Popover`, `AlertDialog`, `RadioGroup`, `Progress`, `Skeleton`, `Avatar`, `Table`, and `Toaster` / `toast`.
- `Modal` takes `role`, `showClose` and `initialFocus`; `AlertDialog` is built on them.
- `Button` exposes its DOM node as `buttonEl`; `Checkbox` takes `ariaLabel`.
- The gallery has Structure, Table, Overlays, Feedback and People sections; 30 primitives.

## 0.2.0

- `Select`: a themed listbox with a drawn popup, keyboard navigation and a selected check. The gallery theme picker uses it; `SelectField` stays native for forms.
- The GitHub Pages site is now a landing page: a sticky nav, the install command with a copy button, package facts, jump links and a footer.

## 0.1.0

- The first extraction from Monos: six themes with light and dark modes, no JavaScript needed to switch.
- Semantic tokens for colour, geometry, type, depth, motion and layers; the Tailwind preset names them.
- Svelte 4 primitives: Button, IconButton, TextField, TextArea, Select, SelectField, SearchField, Checkbox, Switch, Chip, Badge, Card, Menu, Modal, Notice, SegmentedControl, EmptyState, Kbd, Spinner, Tooltip.
- A gallery that shows every component in every theme, a contract test, contrast tests and behaviour tests.

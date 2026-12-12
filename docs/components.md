# Components

Every component is a Svelte 4 component; in a Svelte 5 app it runs in legacy mode, with events through `on:` and slots through `slot=` and `let:`. Labels are props or slots; there are no locale files, stores or API calls in the kit.

A control whose value is not a native input takes `name` and renders hidden inputs, so its value is sent with a native form and reaches a SvelteKit form action. The entries below say what each one sends.

## Button

A ranked action. `primary` is an ink fill and `danger` a danger fill, one per view; `secondary` is framed with `--ui-line-control`; `text` and `quiet` are words with a hover plate, for lower actions and actions inside a sentence. A filled button keeps its fill on hover (a halo) and press (it sinks to 98%), so its text stays above AA.

| Prop       | Type                                              | Default   | Notes                                        |
| ---------- | ------------------------------------------------- | --------- | -------------------------------------------- |
| `variant`  | `primary \| secondary \| text \| quiet \| danger` | `primary` | `quiet` is sentence case; the rest uppercase |
| `size`     | `sm \| md \| lg`                                  | `md`      | 28 / 36 / 44px                               |
| `type`     | string                                            | `button`  |                                              |
| `disabled` | boolean                                           | `false`   |                                              |
| `loading`  | boolean                                           | `false`   | Disables, shows a spinner, `aria-busy`       |
| `full`     | boolean                                           | `false`   |                                              |
| `href`     | string                                            | —         | Renders an `<a>` drawn as the button         |
| `buttonEl` | HTMLButtonElement \| HTMLAnchorElement            | `null`    | The DOM node, for a parent that focuses it   |
| `class`    | string                                            | `''`      |                                              |

Slots: default, `icon`, `trailing`. Event: `click`.

Also `loadingLabel` (`'Working'`), the name of the spinner a busy button shows. A busy button is `aria-disabled`, keeps focus and ignores clicks; it is not `disabled`. In Windows high contrast a filled button takes the system highlight and a word button draws a transparent border, so the rank survives.

With `href` the button is a link, for an action that goes somewhere ("See pricing"); `target`, `rel` and `download` pass through, and `target="_blank"` adds `rel="noopener noreferrer"` unless `rel` is given. An anchor has no `disabled`, so a disabled link loses its `href`, keeps `role="link"` with `aria-disabled="true"`, leaves the tab order and ignores clicks; a busy link does the same but stays focusable, as a busy button does.

## IconButton

| Prop          | Type                   | Default     | Notes                                |
| ------------- | ---------------------- | ----------- | ------------------------------------ |
| `label`       | string                 | required    | `aria-label`; the tooltip repeats it |
| `tooltipText` | string \| `''`         | `label`     | `''` removes the tooltip             |
| `variant`     | `outline \| ghost`     | `outline`   |                                      |
| `size`        | `sm \| md \| lg \| xl` | `md`        | 28 / 36 / 44 / 64px                  |
| `round`       | boolean                | `false`     | The circle instead of the one radius |
| `disabled`    | boolean                | `false`     |                                      |
| `pressed`     | boolean                | `undefined` | Adds `aria-pressed`                  |
| `class`       | string                 | `''`        |                                      |

Slot: default (the icon). Event: `click`.

Also `type` (`'button'`) and `bare` (no size, frame or touch padding, for a host that draws its own). The outline variant reads `--ui-line-control`.

With `href` (and `target`, `rel`) it is a link, named by `label` as before. A disabled link loses its `href` and says `aria-disabled`, as `Button` does; `pressed` applies to a button only.

## BackButton

The way back from a sub-screen: a chevron and a word in one quiet button. It is a button by default (the host owns the history), or a link with `href`. The chevron points to the reading start and flips in right-to-left text.

| Prop       | Type                  | Default     | Notes                                                |
| ---------- | --------------------- | ----------- | ---------------------------------------------------- |
| `label`    | string                | `'Back'`    | Shown unless the default slot replaces it            |
| `href`     | string \| `undefined` | `undefined` | Renders an `<a>` when given                          |
| `target`   | string \| `undefined` | `undefined` | Link only; `_blank` adds a safe `rel`                |
| `rel`      | string \| `undefined` | `undefined` | Replaces the `rel` a new tab gets                    |
| `disabled` | boolean               | `false`     | A disabled link loses its `href` and swallows clicks |
| `class`    | string                | `''`        |                                                      |

Slot: default (the word). Events: `click`, `focus`, `blur`, `keydown`, forwarded.

## Link

A text link outside `Prose` ("Forgot password?", a footer's "Terms", a card's "Read more"), drawn as `Prose` draws its links.

| Prop            | Type                    | Default                | Notes                                                |
| --------------- | ----------------------- | ---------------------- | ---------------------------------------------------- |
| `href`          | string                  | required               |                                                      |
| `tone`          | `ink \| soft \| accent` | `ink`                  | `soft` for footers and metadata lines                |
| `underline`     | `always \| hover`       | `always`               | `hover` only where the context says it is a link     |
| `external`      | boolean                 | `false`                | New tab, `rel="noopener noreferrer"`, an arrow       |
| `externalLabel` | string                  | `'opens in a new tab'` | Said to a screen reader after the text when external |
| `rel`           | string                  | —                      | Replaces the `rel` an external link gets             |
| `class`         | string                  | `''`                   |                                                      |

Slot: default (the text). Events: `click`, `focus`, `blur`, `keydown`.

The kit does not guess from the URL whether a link is external; the host says so. The arrow is not mirrored in right-to-left text, as it points out of the page rather than along the line.

## TextField

| Prop                                    | Type                 | Default                 |
| --------------------------------------- | -------------------- | ----------------------- |
| `value`                                 | string               | `''` (bindable)         |
| `label` / `hint` / `error`              | string               | `''`                    |
| `id`                                    | string               | generated               |
| `type`                                  | string               | `text`                  |
| `name` / `placeholder` / `autocomplete` | string               | `''` / `''` / undefined |
| `size`                                  | `sm \| md \| lg`     | `md`                    |
| `variant`                               | `underline \| boxed` | `underline`             |
| `disabled` / `required`                 | boolean              | `false`                 |
| `class`                                 | string               | `''`                    |

Events: `input`, `change`, `keydown`, `focus`, `blur`.

## TextArea

Same label, hint, error, `variant`, `disabled`, `required` and `class` props as TextField, plus `rows` (4), `name`, `placeholder`, `id`, `value` (bindable). Events: `input`, `change`, `keydown`, `focus`, `blur`.

Also `label`, `hint` and `error`, as on `TextField`.

## ChatPanel

A conversation region with three named slots. The host owns transcript data, scrolling, message state and submit behaviour.

| Prop    | Type    | Default | Notes                                      |
| ------- | ------- | ------- | ------------------------------------------ |
| `label` | string  | `''`    | Names the conversation region              |
| `busy`  | boolean | `false` | Sets `aria-busy` while a turn is in flight |
| `class` | string  | `''`    |                                            |

Slots: `header`, `messages`, `composer`. The messages slot should contain the host's scroll region with an accessible name and live-region behaviour appropriate to the application.

## ChatMessage

A neutral article for one message. The host provides role copy, content and actions; the component adds consistent metadata spacing and a divider.

| Prop       | Type   | Default     | Notes                           |
| ---------- | ------ | ----------- | ------------------------------- |
| `kind`     | string | `assistant` | Semantic variant for the host   |
| `label`    | string | `''`        | Optional author or tool name    |
| `time`     | string | `''`        | Optional displayed time         |
| `datetime` | string | `''`        | Machine-readable `<time>` value |
| `class`    | string | `''`        |                                 |

Slots: default message content and `actions`.

## ChatComposer

A labelled composer group with one token-based frame. It does not submit or own an input value.

| Prop    | Type    | Default | Notes                                      |
| ------- | ------- | ------- | ------------------------------------------ |
| `label` | string  | `''`    | Names the composer group                   |
| `busy`  | boolean | `false` | Sets `aria-busy` while a turn is in flight |
| `class` | string  | `''`    |                                            |

Slots: `before`, default content and `after`.

## Select

A themed single choice: the trigger shows the current label, the popup is drawn by the kit. Use it where the choice is part of the interface (a theme picker, a toolbar mode). For a long form with many options, `SelectField` is the native control.

| Prop          | Type                             | Default         |
| ------------- | -------------------------------- | --------------- |
| `value`       | string                           | `''` (bindable) |
| `options`     | `{ value, label?, disabled? }[]` | `[]`            |
| `label`       | string                           | `''`            |
| `placeholder` | string                           | `Select`        |
| `size`        | `sm \| md \| lg`                 | `md`            |
| `disabled`    | boolean                          | `false`         |
| `name`        | string                           | `''`            |
| `class`       | string                           | `''`            |

With `name`, a hidden input sends the value with a form.

Event: `change` with `{ value, option }`. The trigger opens with Enter/Space or ArrowDown/ArrowUp; arrows, Home and End move; Enter chooses; Escape closes and returns focus; an outside click closes. The list is a `role="listbox"` with `role="option"` rows and `aria-selected`.

## SelectField

| Prop                       | Type                             | Default         |
| -------------------------- | -------------------------------- | --------------- |
| `value`                    | string                           | `''` (bindable) |
| `options`                  | `{ value, label?, disabled? }[]` | `[]`            |
| `label` / `hint` / `error` | string                           | `''`            |
| `placeholder`              | string                           | `''`            |
| `size`                     | `sm \| md \| lg`                 | `md`            |
| `variant`                  | `underline \| boxed`             | `underline`     |

Events: `change`, `focus`, `blur`.

Also `id`, `name`, `disabled` and `required`.

## SearchField

| Prop          | Type             | Default         |
| ------------- | ---------------- | --------------- |
| `value`       | string           | `''` (bindable) |
| `label`       | string           | `Search`        |
| `placeholder` | string           | `Search`        |
| `clearLabel`  | string           | `Clear`         |
| `size`        | `sm \| md \| lg` | `md`            |
| `disabled`    | boolean          | `false`         |
| `class`       | string           | `''`            |

Events: `input`, `clear`, `keydown`, `focus`, `blur`. Escape clears a non-empty value and stops there.

Also `clearable`, `clearOnEscape` and `inputEl` (the native input, for focus).

## Checkbox

`checked` (bindable), `indeterminate` (bindable: a click clears it, as the browser does), `disabled`, `name`, `value` (`'on'`), `required`, `id`, `ariaLabel`, `class`; other attributes reach the input. Slot: label. Event: `change`. `ariaLabel` names a box that has no visible label, as in a table. With `name` it takes part in a native form and sends `value` while checked.

The row is 24px; on a touch screen it is 44px.

## Switch

`checked` (bindable), `disabled`, `name`, `formValue` (`'on'`), `class`. Slot: label. Event: `change` with the new boolean. Renders `<button role="switch" aria-checked>`. With `name`, a hidden input sends `formValue` only while the switch is on, the way a checkbox submits.

## FilterChip

A selectable chip for a filter row: a real button with `aria-pressed`, the active border and a bound `element` for measuring before it is shown.

`active`, `disabled`, `element` (bindable), `class`. Slot: label. Event: `click`.

## Chip

`tone`: `neutral | accent | danger | warning | success`; `size`: `sm | md`; `removable`; `removeLabel`; `class`. Slot: label. Event: `remove`.

## Badge

`tone`: `neutral | accent | danger | warning | success`; `dot`; `class`. Slot: the word.

## PricingTable

`plans` (`{ id, name, description?, price, currency?, cta?, highlighted?, badge?, features? }[]`), `features` (comparison rows, `{ label, group?, values: { [planId]: true | false | string } }[]`), `period` (`monthly | yearly`, bindable), `value` (bindable, the chosen plan with `name`), `name`, `label` (`Plans`), `locale`, `headingLevel` (`3`), `showPeriodSwitch` (`true`), `periodLabel`, `monthlyLabel`, `yearlyLabel`, `perMonthLabel` (`per month`), `perYearLabel` (`per year`), `saveLabel(percent)` (`Save N%`), `recommendedLabel` (`Recommended`), `compareLabel` (`Compare plans`), `featureHeading` (`Feature`), `includedLabel` (`Included`), `notIncludedLabel` (`Not included`), `selectedLabel` (`Selected`), `stickyOffset` (`0px`), `class`. Event: `select` with `{ plan, period }`.

Plans side by side, as many columns as fit at a readable width. `price` is `{ monthly, yearly }`, one number for both periods, or a word such as "Custom"; a number or a decimal string ("12", "9.50") is an amount, drawn by `Price` (whole amounts without cents) in the `locale`; an empty string or a boolean is no amount. The Monthly / Yearly switch appears when a plan has a yearly price. When a yearly price saves against twelve monthly ones, the switch names the best saving and each plan says its own in words. A saving is rounded down so it is never overstated, and a free year or a saving of 100% is not announced. A `highlighted` plan gets a heavier frame and a word, `badge` or `recommendedLabel`, so the emphasis is not colour alone.

Each plan is a list item with a heading at `headingLevel` and a call-to-action link (`cta`) that dispatches `select` and follows its `href`. With `name`, the plans become a radio group in a `fieldset`: the links give way to a native radio stretched over each card, named by the plan and described by its price, so a form sends the choice and `value` holds it.

`features` adds a comparison table with a caption, row headers, `rowgroup` headers for groups, and "Included" / "Not included" spoken for the marks; its header sticks under `stickyOffset` (the height of a sticky site header) while the page scrolls. On a phone the table gives way to a list in each plan, under the same group names, so nothing scrolls sideways. Word values are isolated, so "30 days" keeps its order in right-to-left text.

## Testimonial

`quote` (or the default slot), `name`, `role`, `company`, `avatar` (a picture URL; initials without one), `rating`, `ratingMax` (`5`), `ratingLabel(score, max)` (`Rated N out of M`), `variant` (`card | plain`), `size` (`md | lg`), `class`.

A customer's words as a `figure`: a `blockquote`, then a `figcaption` with the name and "role, company". The avatar is hidden from assistive tech because the name is written beside it. A rating is read-only stars, with half stars, that speak `ratingLabel` with the real value (4.5 stays 4.5).

## Testimonials

`items` (`{ id, quote, name?, role?, company?, avatar?, rating? }[]`), `layout` (`grid | carousel`), `label` (`What customers say`), `ratingMax`, `ratingLabel`, `previousLabel`, `nextLabel`, `slideLabel(n, total)`, `class`.

Several `Testimonial`s. The grid is a named list that fits as many columns as hold a readable quote. The carousel is the kit's `Carousel`, one quote on a phone and two or three side by side on wider screens, with its keyboard, buttons and announcements.

## Card

| Prop          | Type                     | Default |
| ------------- | ------------------------ | ------- |
| `as`          | element name             | `div`   |
| `padding`     | `none \| sm \| md \| lg` | `md`    |
| `interactive` | boolean                  | `false` |
| `selected`    | boolean                  | `false` |
| `class`       | string                   | `''`    |

Every card has `rounded-ui`, a 1px `line` border and `shadow-rest`. `interactive` adds hover lift, deepens the border and makes the card a button (`role="button"`, `tabindex="0"`, Enter/Space); with `as="a"` or `as="button"` the native role is kept. Slot: default. Events (interactive): `click`, `keydown`, `focus`, `blur`.

Do not nest another control inside an interactive card.

Also `bare` (no padding or frame, for a host that draws its own surface).

## Menu

| Prop        | Type                                                         | Default  |
| ----------- | ------------------------------------------------------------ | -------- |
| `items`     | `{ value?, label, icon?, disabled?, danger?, separator? }[]` | `[]`     |
| `label`     | string                                                       | `Menu`   |
| `align`     | `start \| end`                                               | `start`  |
| `placement` | `bottom \| top`                                              | `bottom` |
| `width`     | `menu \| trigger \| auto`                                    | `menu`   |
| `disabled`  | boolean                                                      | `false`  |

Event: `select` with the item.

Slot `trigger` receives:

```svelte
<Menu {items} label="Actions" on:select={...}>
  <svelte:fragment slot="trigger" let:open let:toggle let:triggerProps>
    <Button on:click={toggle} {...triggerProps}>{open ? 'Close' : 'Open'}</Button>
  </svelte:fragment>
</Menu>
```

Without a trigger slot the menu draws a quiet button with `label`. Keyboard: the trigger opens with Enter/Space, ArrowDown opens on the first item and ArrowUp on the last; ArrowUp/Down, Home/End move; Escape closes and returns focus; Tab closes. An outside pointerdown closes.

`icon` is a Svelte component (for example a Lucide icon); it is rendered with `size={16}`, `strokeWidth="1.7"`.

Also `open` (bindable), so a host can open or close the menu itself.

## Modal

`widthClass`, `titleClass` and `descriptionClass` let a host keep its dialog face. Dialogs stack: only the top one answers Escape and holds Tab; a control that autofocuses inside the dialog keeps focus.

| Prop              | Type                    | Default            |
| ----------------- | ----------------------- | ------------------ |
| `open`            | boolean                 | `false` (bindable) |
| `title`           | string                  | `''`               |
| `description`     | string                  | `''`               |
| `size`            | `sm \| md \| lg \| xl`  | `md`               |
| `closeLabel`      | string                  | `Close`            |
| `closeOnBackdrop` | boolean                 | `true`             |
| `closeOnEscape`   | boolean                 | `true`             |
| `role`            | `dialog \| alertdialog` | `dialog`           |
| `showClose`       | boolean                 | `true`             |
| `initialFocus`    | HTMLElement             | `null`             |
| `class`           | string                  | `''`               |

Slots: default, `footer`. Event: `close`.

On open it focuses the dialog, locks page scroll, traps Tab and returns focus on close. Escape and a backdrop click close it (both configurable). The close control has no tooltip; its name is `closeLabel`.

## Notice

`tone`: `info | success | warning | danger | neutral`; `title`; `dismissible`; `dismissLabel`; `class`. Slot: the sentence. Event: `dismiss`. `danger` renders `role="alert"`, everything else `role="status"`.

## SegmentedControl

`options` (`{ value, label?, disabled? }[]`), `value` (bindable), `label`, `size` (`sm | md | lg`), `disabled`, `variant` (`line | pill`), `wrap`, `class`. Event: `change`. Renders a group of buttons with `aria-pressed`.

Also `full` (the control fills its row). The chosen plate glides between segments. `variant="pill"` draws the sign-in switch: a full pill track on the second surface with the pressed segment filled ink and its text on the canvas. `wrap` lets long labels wrap and the segments shrink to the width they are given (the group is capped at that width and grows taller instead of holding one line); pair it with `full` to share the width equally.

## EmptyState

`title`, `description`, `class`. Slots: `icon`, `actions`.

## Icon

`name`, `size` (`16`, px), `class`. One stroke set for the interface: stroke 1.7 on a 24 grid, no fill, drawn at every size with the same stroke. Names: `grid`, `search`, `eye`, `check`, `plus`, `alert`, `file`, `audio`, `list`, `feed`, `folder`, `user`, `video`, `link`, `refresh`, `expand`, `collapse`, `send`, `deck`, `chevron`, `bookmark`, `share`, `close`, `back`, `forward`, `trash`, `download`, `copy`, `external`, `settings`, `filter`, `unread`, `qr`. An unknown name draws nothing. The mark is decorative (`aria-hidden`); name the action beside it, or use `IconButton` when the icon is the whole control.

## Kbd

`class`. Slot: the key. Renders `<kbd>` with the one radius and the whisper size.

## Spinner

`size`: `xs | sm | md | lg | xl`; `label`. Without a label it is `aria-hidden`; with one it is `role="status"`.

## Tooltip

`text`, `placement` (`bottom | top`), `align` (`center | start | end`), `class`. Slot: the element to hint. It is a wrapper; the hint is visual only.

The same behaviour is available as an action:

```svelte
<button use:tooltip={'Delete'}>…</button>
<button use:tooltip={{ text: 'Deletes the note for good', placement: 'top' }}>…</button>
```

It waits 450 ms under the pointer, shows at once on keyboard focus, hides on click, Escape, blur or leave, and never appears below 640px.

## Tabs

The tab list of the WAI-ARIA pattern. `items` are data; the panel comes through the `panel` slot and receives the active id.

| Prop      | Type                         | Default         |
| --------- | ---------------------------- | --------------- |
| `items`   | `{ id, label, disabled? }[]` | `[]`            |
| `value`   | string                       | `''` (bindable) |
| `label`   | string                       | `''`            |
| `variant` | `line \| pill`               | `line`          |
| `class`   | string                       | `''`            |

Event: `change` with the new id. One tab is in the tab order; ArrowLeft/ArrowRight, Home and End move and select; disabled items are skipped. With a `panel` slot the component renders `role="tabpanel"`, `aria-labelledby` and `tabindex="0"`.

```svelte
<Tabs items={tabs} bind:value={tab} label="Note view">
  <svelte:fragment slot="panel" let:active>
    {#if active === 'write'}…{/if}
  </svelte:fragment>
</Tabs>
```

Also `closable` and `closeLabel`: Delete on a tab dispatches `close` with its id, and each tab shows a small cross for the pointer. The cross is out of the tab order and hidden from assistive technology, so the tab list holds only tabs. The current tab's line (and the pill's plate) glides between tabs.

## Accordion

A stack of disclosures.

| Prop           | Type                                   | Default         |
| -------------- | -------------------------------------- | --------------- |
| `items`        | `{ id, title, content?, disabled? }[]` | `[]`            |
| `open`         | string[]                               | `[]` (bindable) |
| `multiple`     | boolean                                | `false`         |
| `label`        | string                                 | `''`            |
| `headingLevel` | 2–6                                    | `3`             |
| `class`        | string                                 | `''`            |

Event: `change` with the new open ids. The default slot receives `item`; without a slot, `item.content` is rendered. The trigger is a heading button with `aria-expanded` and `aria-controls`; the panel is a `role="region"`.

```svelte
<Accordion {items} bind:open let:item>{item.body}</Accordion>
```

## Popover

An anchored, non-modal panel for arbitrary content.

| Prop                               | Type                           | Default            |
| ---------------------------------- | ------------------------------ | ------------------ |
| `open`                             | boolean                        | `false` (bindable) |
| `placement`                        | `bottom \| top`                | `bottom`           |
| `align`                            | `start \| center \| end`       | `start`            |
| `width`                            | `sm \| md \| lg \| xl \| auto` | `md`               |
| `label`                            | string                         | `''`               |
| `focusOnOpen`                      | boolean                        | `false`            |
| `closeOnEscape` / `closeOnOutside` | boolean                        | `true`             |
| `class`                            | string                         | `''`               |

Events: `open`, `close`. The `trigger` slot receives `open`, `toggle` and `triggerProps` (spread them on the trigger). Without a slot it draws a quiet button named by `label`. The panel is a `role="dialog"`; it flips above the trigger when there is no room below. An outside pointerdown or Escape closes it; `focusOnOpen` moves focus to the first control.

Also `closeOnFocusOut` (`true`): when Tab leaves the panel for another part of the page it closes, so it never covers the field a person moved to. Escape closes only the topmost overlay. The panel measures itself when it mounts, however it was opened, and grows from the side it ends up on.

## AlertDialog

| Prop                    | Type                | Default            |
| ----------------------- | ------------------- | ------------------ |
| `open`                  | boolean             | `false` (bindable) |
| `title` / `description` | string              | `''`               |
| `confirmLabel`          | string              | `Confirm`          |
| `cancelLabel`           | string              | `Cancel`           |
| `tone`                  | `danger \| neutral` | `danger`           |
| `loading`               | boolean             | `false`            |
| `closeOnConfirm`        | boolean             | `true`             |
| `closeOnEscape`         | boolean             | `true`             |

Events: `confirm`, `cancel`. It is a `role="alertdialog"` with no close cross and no backdrop dismissal; focus starts on Cancel. The default slot adds body content; the footer is fixed to Cancel and Confirm. With `closeOnConfirm={false}` the product owns closing, which is what an async action needs; set `loading` while it runs.

## RadioGroup

| Prop          | Type                                           | Default         |
| ------------- | ---------------------------------------------- | --------------- |
| `value`       | string                                         | `''` (bindable) |
| `options`     | `{ value, label?, description?, disabled? }[]` | `[]`            |
| `label`       | string                                         | `''`            |
| `name`        | string                                         | generated       |
| `orientation` | `vertical \| horizontal`                       | `vertical`      |
| `disabled`    | boolean                                        | `false`         |
| `class`       | string                                         | `''`            |

Event: `change` with the value. Real `<input type="radio">` elements share one name, so the browser moves with the arrow keys; the circle and its dot are drawn by the kit.

## Progress

| Prop            | Type                                             | Default  |
| --------------- | ------------------------------------------------ | -------- |
| `value`         | number                                           | `0`      |
| `max`           | number                                           | `100`    |
| `label`         | string                                           | `''`     |
| `tone`          | `accent \| success \| warning \| danger \| info` | `accent` |
| `size`          | `sm \| md \| lg`                                 | `md`     |
| `indeterminate` | boolean                                          | `false`  |
| `class`         | string                                           | `''`     |

`role="progressbar"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`; indeterminate omits the value. The label is the accessible name, not a visible caption. The indeterminate sweep stops under reduce motion.

## Skeleton

`width` (`100%`), `height` (`1rem`), `rounded` (`ui | full`), `class`. It is `aria-hidden`; set the size the content will need so the page does not move when it arrives. The pulse stops under reduce motion.

## PasswordField

The props of `TextField` without `type` (`value`, `label`, `hint`, `error`, `id`, `name`, `placeholder`, `size`, `variant`, `disabled`, `required`, `class`), plus `autocomplete` (`current-password`), `visible` (`false`, bindable), `showLabel` (`Show password`), `strength` (`false`), `score(password)` (0 to 4), `strengthLabel` (`Strength`), `strengthLabels` (`['Too weak', 'Weak', 'Fair', 'Good', 'Strong']`), `requirements` (`{ label, test(password) }[]`), `metLabel` (`met`), `unmetLabel` (`not met`). Events: `input`, `change`, `keydown`, `focus`, `blur`, and `toggle` with the new `visible`.

The eye is a toggle button (`aria-pressed`) whose name stays `showLabel`, as the WAI-ARIA toggle pattern asks. A pointer press on it keeps focus and the selection in the field. `strength` draws four segments and the word for the level from `strengthLabels`, so the level is never colour alone. The word sits in a polite live region, said when the level changes, and is part of the field's description. Without `score`, a small built-in estimate is used: it rewards length first, then a mix of letters, digits and symbols, and marks down common passwords, keyboard runs and repeats. It is a hint for the person typing, not a policy; bring your own estimator for that. Each line of `requirements` is ticked when its test passes and says `metLabel` or `unmetLabel` to a screen reader. Use `autocomplete="new-password"` on a sign-up or change form, so a password manager offers a new password.

## AvatarGroup

`people` (`{ name, src?, alt?, status? }[]`), `max` (`4`), `size` (`xs | sm | md | lg`, `sm`), `label` (overrides the group's name), `groupLabel(people, rest)`, `moreLabel(count)` (`Show N more people`), `listLabel` (`People`), `statusLabels` (`{ online, away, offline }`), `class`.

Overlapping avatars for the people on a document or a call. Each one lies over the next and tucks under the one before it on the start side, so the stack mirrors in right-to-left text and every status dot stays in sight. The group is `role="group"` with one name, "6 people: Ada Lovelace, Grace Hopper and 4 more". The avatars themselves are hidden from assistive tech, so the names are not read twice. Past `max`, a "+N" button (`aria-expanded`) opens a `Popover` listing the rest, with each status in words.

## NotificationCenter

`items` (`{ id, title, body?, time, read?, href? }[]`, bindable), `open` (bindable), `label` (`Notifications`), `unreadLabel(count)` (`N unread`), `announce(count)` (`N unread notifications`), `newLabel` (`New`), `earlierLabel` (`Earlier`), `markReadLabel` (`Mark as read`), `markAllLabel` (`Mark all as read`), `unreadWord` (`Unread`), `emptyLabel` (`You are all caught up.`), `locale`, `max` (`99`, the badge shows `99+` past it), `class`. Events: `open`, `read` with `{ id }`, `readall`, `select` with `{ item }`.

A bell `IconButton` whose name carries the unread count ("Notifications, 3 unread"); the badge is only its picture. The panel is a `Popover`: unread items first under `newLabel`, the rest under `earlierLabel`, each with its `RelativeTime` and "Unread" said before an unread title. Marking one or all as read updates `items` and dispatches `read` or `readall`, so a host that keeps its own list can write the change back. Focus follows an item that was marked read as it moves to the earlier group. Choosing an item dispatches `select` and marks it read; an item with `href` is a link. Up and Down, Home and End move between the items; Escape closes and returns to the bell. When the unread count grows while the page is open, `announce(count)` is said once in a polite live region; the first count and reading stay quiet.

## Tour

`steps` (`{ target, title, body?, placement? }[]`, where `target` is an element or a CSS selector and `placement` is `bottom | top | left | right`), `open` and `step` (from 0, both bindable), `label` (`Tour`, the card's name when a step has no title), `backLabel` (`Back`), `nextLabel` (`Next`), `skipLabel` (`Skip`), `doneLabel` (`Done`), `stepLabel(n, total)` (`Step n of total`), `padding` (`6`, around the target), `closeOnEscape` (`true`), `class`. Events: `change` with `{ step }`, `finish`, `skip` with `{ step }`.

A guided walk through a screen. The page is dimmed with the scrim and a cut-out around the target, and a card beside it is placed with the kit's floating rules: it flips when there is no room, and `left` and `right` mirror in right-to-left text. A step whose target is missing is shown in the middle of the window, over a full scrim. Each step's card is a modal dialog named by its title and described by its text. It takes focus as it appears, so a screen reader reads the step, and Tab stays inside it. Next moves on and Done ends the tour (`finish`). Skip or Escape ends it at any step (`skip`). Either way, focus goes back to what had it before. The target is scrolled into view. The cut-out and the card follow scrolling, resizing and the target's own size, measured once a frame. With reduced motion the scroll jumps and nothing slides. The page cannot be clicked during a tour, so a stray click cannot lose it.

## Avatar

| Prop           | Type                         | Default     |
| -------------- | ---------------------------- | ----------- |
| `src`          | string                       | `''`        |
| `alt` / `name` | string                       | `''`        |
| `size`         | `xs \| sm \| md \| lg \| xl` | `md`        |
| `status`       | `online \| away \| offline`  | `undefined` |
| `class`        | string                       | `''`        |

With `src` it shows the picture; without it, the initials of `name` (two letters); a failed image falls back to the initials and dispatches `error` with the `src`, so a host whose picture addresses expire can fetch a fresh one — a new `src` brings the picture back. Circles are round by nature; the status dot sits on the edge.

## Table

| Prop              | Type                                                      | Default           |
| ----------------- | --------------------------------------------------------- | ----------------- |
| `columns`         | `{ key, label, align?, width?, sortable?, sortValue? }[]` | `[]`              |
| `rows`            | object[]                                                  | `[]`              |
| `rowKey`          | string \| `(row) => key`                                  | `id`              |
| `caption`         | string                                                    | `''`              |
| `density`         | `comfortable \| compact`                                  | `comfortable`     |
| `selectable`      | boolean                                                   | `false`           |
| `selected`        | key[]                                                     | `[]` (bindable)   |
| `sort`            | `{ key, direction } \| null`                              | `null` (bindable) |
| `manualSort`      | boolean                                                   | `false`           |
| `stickyHeader`    | boolean                                                   | `true`            |
| `emptyLabel`      | string                                                    | `No rows`         |
| `selectAllLabel`  | string                                                    | `Select all rows` |
| `selectRowLabel`  | `(row, index) => string`                                  | `Select row N`    |
| `resizable`       | boolean                                                   | `false`           |
| `widths`          | `{ [key]: px }`                                           | `{}` (bindable)   |
| `minColumnWidth`  | number (px)                                               | `64`              |
| `resizeLabel`     | `(column) => string`                                      | `Resize <label>`  |
| `hiddenColumns`   | key[]                                                     | `[]` (bindable)   |
| `columnsMenu`     | boolean                                                   | `false`           |
| `columnsLabel`    | string                                                    | `Columns`         |
| `virtual`         | boolean                                                   | `false`           |
| `rowHeight`       | number (px)                                               | `40`              |
| `height`          | number (px)                                               | `400`             |
| `overscan`        | number (rows)                                             | `6`               |
| `filters`         | `{ [key]: value }`                                        | `{}` (bindable)   |
| `manualFilter`    | boolean                                                   | `false`           |
| `groupBy`         | key \| `(row) => groupKey` \| `null`                      | `null`            |
| `groupLabel`      | `(groupKey, rows) => string`                              | the key           |
| `collapsedGroups` | groupKey[]                                                | `[]` (bindable)   |

Filter and group labels, all props: `filterLabel(column, value)` (`Filter Name` or `Filter Name: value`), `filterFieldLabel(column)` (`Filter by Name`), `anyLabel` (`Any`), `clearFilterLabel` (`Clear`), `clearFiltersLabel` (`Clear filters`), `removeFilterLabel(column, value)`, `resultsLabel(count)` (`4 rows`), `groupCountLabel(count)` (`4 rows`), `selectGroupLabel(label)` (`Select <label>`).

Events: `sort` with the next sort or `null`, `select` with the selected keys, `resize` with `{ key, width }` when a drag ends or a key changes a width, `columns` with the hidden keys, `filter` with the filters, `group` with the collapsed group keys. A sort cycles ascending, descending and off; without `manualSort` the table sorts by the column key (or `sortValue(row)`). The header uses `aria-sort`; the caption is screen-reader only. Cells render `row[column.key]` or the `cell` slot (`let:row let:column let:value`); `empty` replaces the empty row. Row actions belong in a cell, not on the row. A column's `align` (`left | center | right`) is drawn as start, centre and end, so it mirrors in right-to-left text.

With `resizable`, each header carries a WAI-ARIA window splitter (`role="separator"`, named by `resizeLabel`). Drag it, or focus it and use Left/Right (16px, 64px with Shift; they follow the reading direction); Enter or a double click drops the column's entry from `widths`, back to its `width`. The separator always reports `aria-valuenow`, the stored width or the drawn one, and `aria-valuemin` is `minColumnWidth`. `columnsMenu` puts a `columnsLabel` button above the table that opens a popover of checkboxes, one per column; the last visible column cannot be hidden.

With `virtual`, the table scrolls in a box at most `height` pixels tall and only the rows in view are in the page, plus `overscan` rows each side; every row has to be `rowHeight` pixels tall. The table keeps `aria-rowcount` and each row its `aria-rowindex`, so a screen reader still hears the real size and position. Rows outside the window are not in the page, as in `VirtualList`.

A column with `filter: 'text'` or `filter: 'select'` gets a funnel button in its header; `filterOptions` lists a select filter's choices (strings or `{ value, label }`), and `filterValue(row)` can give a column something other than its cell to match. The button opens a small dialog with one field, moved to the body so the table's sideways scroll cannot clip it; Escape returns focus to the button, Enter in a text field closes it, and the filter applies as a person types. A text filter matches anywhere in the cell, ignoring case; a select filter matches exactly. An active filter colours its funnel, puts its value in the button's name ("Filter Kind: Folder") and shows as a removable chip above the table beside "Clear filters"; after each change the row count is announced through a polite live region. Rows are filtered before they are sorted, and "Select all" selects the rows that pass. With `manualFilter`, the table only reports `filters` and the host passes the filtered rows.

`groupBy` puts the rows under a header row per group. Groups come in the order they first appear after sorting, so sorting by the grouping column orders the groups, and rows are sorted inside each group. A header is a button with `aria-expanded` that folds its rows (the keys are kept in `collapsedGroups`), with the label and the row count; with `selectable` its checkbox selects or clears the group's rows and shows a mixed state when some are chosen. Grouping works with `virtual`: a header is a row of the same `rowHeight`, and `aria-rowcount` and `aria-rowindex` count headers and visible rows.

An editable cell is an `InlineEdit` in the `cell` slot; the table stays a plain table and the host writes the change back to its rows:

```svelte
<Table {columns} rows={notes} resizable columnsMenu virtual height={360} rowHeight={44}>
  <svelte:fragment slot="cell" let:row let:column let:value>
    {#if column.key === 'name'}
      <InlineEdit {value} label="Name" required on:save={(event) => rename(row, event.detail.value)} />
    {:else}
      {value}
    {/if}
  </svelte:fragment>
</Table>
```

The gallery's "A large table" is this table with two thousand rows.

## Toaster and toast

`Toaster` renders the queue; mount one near the app root.

| Prop           | Type                                                                    | Default        |
| -------------- | ----------------------------------------------------------------------- | -------------- |
| `position`     | `bottom-right \| bottom-left \| top-right \| top-left \| bottom-center` | `bottom-right` |
| `max`          | number (at most 4, the queue's length)                                  | `4`            |
| `dismissLabel` | string                                                                  | `Dismiss`      |

The store functions are exported beside it:

```js
import { toast, dismissToast, clearToasts, toasts, Toaster } from '@monos/ui';

toast('Saved');
toast({ title: 'Sync failed', description: 'The token cannot write.', tone: 'danger', duration: 0 });
toast({ title: 'Deleted', tone: 'success', action: { label: 'Undo', onClick: undo } });
```

`toast(options | string)` returns the id. `title`, `description`, `tone` (`neutral | info | success | warning | danger`), `duration` (5000; `0` keeps it) `action` (`{ label, onClick }`) and `id` (a toast with the id of a shown one replaces it) are the options. The store keeps four; older messages are dropped and their timers cleared. A danger toast is `role="alert"`; the rest are `role="status"`. The action dismisses after `onClick`.

## ErrorSummary

`errors` (`{ id, message }[]` or `{ [name]: message }`), `idFor(name)` (`name`), `form` (from `createForm`), `title` (`There is a problem`), `description`, `headingLevel` (`2`), `focusKey`, `focusOnMount`, `class`.

A form's errors in one box above it, each a link to its field, after the GOV.UK pattern. It renders nothing while there are no errors and lists them in the order their fields stand on the page. A link scrolls to its field and focuses it; a group such as a fieldset or a radio group gives focus to its first control. The box is a region labelled by its heading and takes focus when `focusKey` changes while it has errors, so a screen reader reads the heading and the list at once. A later edit that changes the list does not move focus. With `form`, it reads that form's errors and ids and takes focus for each failed submit, also when it is only rendered while there are errors and mounts just after the submit. A summary that appears because a field was left with an error leaves focus alone, and the form focuses the first bad field itself only when no summary took the attempt. `focusOnMount` also focuses it when it first appears with errors, for a page a server sent back after a submit without scripts.

## Form validation

`createForm({ initial, rules, validateOn, idFor })` and the rules `required`, `minLength`, `maxLength`, `min`, `max`, `pattern`, `email`, `match(otherField)`, plus `check` and `focusField`, all exported from `@monos/ui`. There is no dependency.

```svelte
<script>
  import { createForm, required, email, minLength, ErrorSummary, TextField, PasswordField, Button } from '@monos/ui';

  const form = createForm({
    initial: { email: '', password: '' },
    rules: { email: [required('Enter your email address.'), email()], password: minLength(10) },
  });
  const { values, errors, submitting } = form;

  async function save(data) {
    const response = await fetch('/signup', { method: 'POST', body: JSON.stringify(data) });
    if (!response.ok) return { errors: await response.json() }; // { email: 'That address has an account.' }
  }
</script>

<form method="post" use:form.enhance={save}>
  <ErrorSummary {form} />
  <TextField id="email" name="email" label="Email" bind:value={$values.email} error={$errors.email || ''} />
  <PasswordField
    id="password"
    name="password"
    label="Password"
    bind:value={$values.password}
    error={$errors.password || ''}
  />
  <Button type="submit" loading={$submitting}>Create account</Button>
</form>
```

- **Rules.** A rule is `(value, values) => message`, with `''` meaning it passes. A field takes one rule or a list, and the first message wins. The built-ins take their message as a string or a function of their number, and the defaults are English. `required` refuses a blank string, an empty list and an unticked box, not a zero. The length and limit rules skip an empty value, so pair them with `required`. `email` catches a typo, not a dead mailbox.
- **Stores.** `values`, `errors` (`{ [name]: message }`), `touched`, `submitting`, `submitted` and `attempts` (one more for each submit that ends in errors). Bind fields to `$values.name` and pass `$errors.name` to their `error`.
- **When fields are checked.** `validateOn` is `blur` (the default), `input` or `submit`. A field that shows an error is checked again on every change, whatever the setting, so a fixed mistake clears at once. A repeated password follows its original the same way. Changes are compared deeply, so `bind:value={$values.address.city}` counts; plain objects, lists and dates are compared by content, and anything else (a `File`, a `Map`, a `Set`, an object without a prototype) by reference, as is a cycle where it closes.
- **Submit.** `use:form.enhance={save}` on the `<form>` reads each field's blur from the focus leaving a control whose `name` or `id` is a field (moving between the radios or checkboxes of one group, or inside the field's element, is not leaving it), and sends the submit through `form.handleSubmit(save)`. That stops the browser's submit, marks every field touched, and calls `save(values, form)` only when all pass. When some fail, it focuses the `ErrorSummary` or, without one, the first bad field on the page. `save` may be async: a second submit while one is in flight is ignored, `submitting` is true meanwhile, and a returned `{ errors }` (or a call to `form.setErrors`) shows the server's answer on the fields. A server's error stays on its field until that field is edited, whatever else changes. A submit that fails the client's rules keeps the server's errors on the other fields. One that passes clears them and lets the server answer again, so an error the person cannot fix by editing (a form-wide `_form`, a "try again later") never locks the form. A `save` that throws ends `submitting`; through the action it becomes a cancelable `formerror` event on the form (`event.detail.error`), and goes to the console when nothing cancels it. `handleSubmit` used directly rejects instead. A `reset()` during a submit drops that submit's late answer. Without `save`, a valid form is left to the browser, which posts it to its `action`: client checks in front of a plain form action. `on:submit={form.handleSubmit(save)}` works without the action.
- **Ids.** `idFor(name)` gives a field's element id (the name itself by default). It has to match the `id` the field renders, so the summary's links and the focus land on it. Use a prefix when one page holds two forms.
- **Without scripts.** The form stays a real `<form>` with named fields, so it posts to its `action` when scripts are off, as a SvelteKit form action expects. The server then renders the page with the errors in the fields and an `ErrorSummary` with `focusOnMount`.

## Fieldset

`legend`, `hint`, `disabled`, `class`. A native `<fieldset>` with a legend; the default slot holds the controls. Disabling the fieldset disables everything inside it.

## FieldControl

`as` (`input | select | textarea`), `value`, `type`, `options`, `id`, `name`, `placeholder`, `disabled`, `rows`, `inputEl`, `bare`, `variant` (`underline | boxed`), `size`, `class`. A native field with the kit geometry, for a product that already owns its label, hint and error. The same class is exported as `fieldControlClass({ variant, size, extraClass })`.

## FormField

A label, a hint and an error around a control the kit does not wrap.

| Prop             | Type    | Default |
| ---------------- | ------- | ------- |
| `label`          | string  | `''`    |
| `hint` / `error` | string  | `''`    |
| `forId`          | string  | `''`    |
| `required`       | boolean | `false` |
| `class`          | string  | `''`    |

The slot receives `describedBy`; put it on the control's `aria-describedby`. An error is `role="alert"` and wins over the hint. Without `forId` the label is a `span`, so pass the control's id when there is one.

## Slider

A native `<input type="range">`, themed.

| Prop                       | Type                | Default           |
| -------------------------- | ------------------- | ----------------- |
| `value`                    | number              | `0` (bindable)    |
| `min` / `max` / `step`     | number              | `0` / `100` / `1` |
| `label` / `hint` / `error` | string              | `''`              |
| `id`                       | string              | generated         |
| `disabled`                 | boolean             | `false`           |
| `name`                     | string              | `''`              |
| `showValue`                | boolean             | `true`            |
| `format`                   | `(value) => string` | `null`            |
| `class`                    | string              | `''`              |

Events: `input` and `change` with the number. The track is filled to the value; the thumb is a circle because a thumb is round by nature. Keyboard is the browser's range behaviour. `name` goes on the native input, so the number submits with a form.

## Combobox

A searchable single choice. The input is the combobox; the popup is a listbox.

| Prop                        | Type                             | Default                |
| --------------------------- | -------------------------------- | ---------------------- |
| `value`                     | string                           | `''` (bindable)        |
| `options`                   | `{ value, label?, disabled? }[]` | `[]`                   |
| `label` / `placeholder`     | string                           | `''`                   |
| `emptyLabel` / `clearLabel` | string                           | `No results` / `Clear` |
| `hint` / `error`            | string                           | `''`                   |
| `disabled`                  | boolean                          | `false`                |
| `name`                      | string                           | `''`                   |
| `id`                        | string                           | generated              |
| `class`                     | string                           | `''`                   |

Event: `change` with `{ value, option }`; `option` is `null` when cleared. With `name`, a hidden input sends the value with a form. Focusing opens the list; typing filters by label and value; ArrowDown/ArrowUp, Home/End move; Enter chooses; Escape closes; Tab closes. The list has `role="listbox"` and the input names the active option with `aria-activedescendant`.

## MultiSelect

The multiple version of Combobox. Selected values are chips inside the field.

| Prop                                        | Type                             | Default                               |
| ------------------------------------------- | -------------------------------- | ------------------------------------- |
| `values`                                    | string[]                         | `[]` (bindable)                       |
| `options`                                   | `{ value, label?, disabled? }[]` | `[]`                                  |
| `label` / `placeholder`                     | string                           | `''`                                  |
| `emptyLabel` / `clearLabel` / `removeLabel` | string                           | `No results` / `Clear all` / `Remove` |
| `hint` / `error`                            | string                           | `''`                                  |
| `disabled`                                  | boolean                          | `false`                               |
| `name`                                      | string                           | `''`                                  |
| `id`                                        | string                           | generated                             |
| `class`                                     | string                           | `''`                                  |

Event: `change` with the values array. With `name`, one hidden input per value is sent under that name, as a `<select multiple>` sends them. The list stays open while picking; Backspace with an empty query removes the last value; each chip has a named remove button; the listbox is `aria-multiselectable="true"`.

## DatePicker

A field with a drawn calendar.

| Prop                                         | Type             | Default                                   |
| -------------------------------------------- | ---------------- | ----------------------------------------- |
| `value`                                      | ISO `YYYY-MM-DD` | `''` (bindable)                           |
| `label` / `placeholder`                      | string           | `''` / `Select a date`                    |
| `hint` / `error`                             | string           | `''`                                      |
| `min` / `max`                                | ISO string       | `''`                                      |
| `locale`                                     | BCP 47 tag       | the browser's language                    |
| `firstDay`                                   | `0 \| 1`         | `1` (Monday)                              |
| `clearable`                                  | boolean          | `true`                                    |
| `clearLabel` / `previousLabel` / `nextLabel` | string           | `Clear` / `Previous month` / `Next month` |
| `disabled` / `required`                      | boolean          | `false`                                   |
| `name`                                       | string           | `''`                                      |
| `id`                                         | string           | generated                                 |
| `class`                                      | string           | `''`                                      |

Event: `change` with the ISO string, or `''` when cleared. With `name`, a hidden input sends the ISO string with a form. The visible date and the month/weekday names come from `Intl`; the kit owns no date engine. `min`/`max` are compared as strings, which is why the value is ISO. Keyboard: arrows move by day/week, Home/End to the week's edges, PageUp/PageDown by month, Escape closes and returns focus.

Also `panelLabel` (`'Date'`, the panel's name when there is no `label`) and `requiredLabel` (`'required'`, said after the label when `required`). `locale` defaults to the browser's language. The trigger is named by the label and the chosen date together.

## FileUpload

A drop zone and a file list.

| Prop                    | Type    | Default                            |
| ----------------------- | ------- | ---------------------------------- |
| `files`                 | File[]  | `[]` (bindable)                    |
| `accept`                | string  | `''`                               |
| `multiple`              | boolean | `true`                             |
| `disabled`              | boolean | `false`                            |
| `label` / `chooseLabel` | string  | `Drop files here` / `Choose files` |
| `removeLabel`           | string  | `Remove`                           |
| `hint` / `error`        | string  | `''`                               |
| `compact`               | boolean | `false`                            |
| `class`                 | string  | `''`                               |

Event: `change` with the files array. The component picks and lists files; it does not upload. `accept` filters the picker; a dropped file is not filtered by the component. Drop, click and Enter/Space open the picker; each file has a named remove button. With `compact` the drop zone and the list go away and only a secondary `chooseLabel` button remains, for a file action that sits in a row of other buttons and is read the moment it is picked.

## Breadcrumbs

`items` (`{ label, href? }[]`), `label` (`Breadcrumb`), `class`. The last item is the current page (`aria-current="page"`) and is not a link. The separators are a decorative slash, not a middle dot.

## PageHeader

`title`, `description`, `level` (1–6), `class`. Slot `actions`. It draws the page's heading, a sentence and the actions at the top right; the heading level is a prop because a page header is not always the document's first heading.

## Pagination

| Prop                          | Type   | Default                       |
| ----------------------------- | ------ | ----------------------------- |
| `page`                        | number | `1` (bindable)                |
| `pages`                       | number | `1`                           |
| `label`                       | string | `Pagination`                  |
| `previousLabel` / `nextLabel` | string | `Previous page` / `Next page` |
| `class`                       | string | `''`                          |

Event: `change` with the new page. Up to seven pages are all shown; longer ranges keep first, last and the current neighbourhood, with a real ellipsis for the gaps. The current button has `aria-current="page"`.

## Drawer

A modal panel from the side. Use it for navigation or a long filter form on a phone.

| Prop                                | Type                   | Default            |
| ----------------------------------- | ---------------------- | ------------------ |
| `open`                              | boolean                | `false` (bindable) |
| `title` / `description`             | string                 | `''`               |
| `side`                              | `right \| left`        | `right`            |
| `size`                              | `sm \| md \| lg \| xl` | `md`               |
| `closeLabel`                        | string                 | `Close`            |
| `closeOnBackdrop` / `closeOnEscape` | boolean                | `true`             |
| `class`                             | string                 | `''`               |

Events: `close`. Slots: default, `footer`. It locks the page, traps Tab, focuses the panel, closes on Escape or the backdrop, and returns focus on close. The panel slides in; under reduce motion it appears without movement.

## MarkdownEditor

`value` (bindable), `label`, `hint`, `error`, `id`, `name`, `placeholder`, `rows` (`8`), `disabled`, `required`, `render(markdown)` (returns HTML), `labels`, `class`. Events: `input` with the text, `mode` with `write` or `preview`, and `change`, `focus` and `blur` from the textarea.

A Markdown textarea with a formatting toolbar. Bold, italic, code, link, heading, bulleted and numbered list, quote and code block each wrap or prefix the selection, and a second press takes the mark off. A list prefix goes on every selected line, and a numbered one counts up. Keys: mod+B, mod+I and mod+K format; Enter continues a list, a task list (the box comes back unticked) or a quote, and ends it on an empty item; Tab and Shift+Tab move list items in and out. Tab anywhere else still leaves the field, so the keyboard is never caught in it. Edits go through the browser's own text insertion, so undo and redo keep working. The toolbar is one tab stop (`Toolbar`) and every button is named; a press keeps the selection in the text. The text takes its direction from its first letters (`dir="auto"`), so Markdown marks stay at the start of a line in any language.

With `render`, Write and Preview tabs appear and the preview shows `render(value)` inside `Prose`. **The kit does not parse Markdown and does not sanitize the HTML `render` returns**: run it through a sanitizer such as DOMPurify. With `name`, the textarea sends the Markdown from either tab. `labels` renames the buttons and tabs: `toolbar`, `bold`, `italic`, `code`, `link`, `heading`, `bullet`, `numbered`, `quote`, `codeblock`, `write`, `preview` and `emptyPreview`.

## RichTextEditor

`value` (bindable HTML), `label`, `hint`, `error`, `id`, `name`, `placeholder`, `minHeight` (`10rem`), `disabled`, `required`, `labels`, `class`. Events: `input` with the cleaned HTML, `focus` and `blur`.

A small rich text field on `contenteditable`, with no dependency: bold, italic, inline code, links, two heading levels (`h2`, `h3`), bulleted and numbered lists and quotes. The set is small on purpose: the browser's editing commands handle it reliably and are erratic past it, so there are no tables, pictures, colours, underline or alignment.

Every value in and out goes through one cleaner. A value from the host, a paste and a drop are cleaned before they enter, and what the field reports is cleaned again. Only the tags above survive (`b` and `i` become `strong` and `em`, `h1` becomes `h2`, `h4` to `h6` become `h3`, and a `div` becomes a paragraph). Scripts, styles, frames, forms and pictures are dropped with their contents; unknown tags are unwrapped; every attribute goes except a link's `href`. That `href` must be http, https or mailto, a bare domain gets https, and a link also gets `rel="noopener noreferrer nofollow"`. A plain-text paste becomes paragraphs and line breaks. An editor holding nothing reports `''`. The cleaner runs in the browser: clean the HTML again where you store it.

The field is `role="textbox"` with `aria-multiline`, named by `label`. The toolbar is one tab stop, and its pressed states follow the selection. mod+B and mod+I format. mod+K and the link button open a small popover with an address field: Enter applies, Remove link unlinks, and a refused address says why. Undo follows the browser, which keeps typing and the built-in commands but may not keep inline code. With `name`, a hidden input sends the HTML with a form. `labels`: `toolbar`, `bold`, `italic`, `code`, `link`, `h2`, `h3`, `bullet`, `numbered`, `quote`, `linkAddress`, `applyLink`, `removeLink` and `invalidLink`.

## CommentThread

`comments` (`{ id, author: { name, avatar? }, body, createdAt, replies?, resolved? }[]`), `label` (`Comments`), `locale`, `canReply` (`true`), `canResolve` (`true`), `composer` (`true`), `placeholder`, `labels`, `class`. Slot: `body` (`let:comment`). Events: `submit` with `{ body }`, `reply` with `{ id, body }` (the top comment's id) and `resolve` with `{ id, resolved }`.

A discussion beside a document: a named region holding a list of comments, each an `article` named by its author, with an `Avatar`, a `RelativeTime` and one level of replies. The host owns the data and shows what comes back. Reply opens a box under the thread with focus in it; mod+Enter or the button sends, and Escape closes it and puts focus back on Reply. A resolved thread folds to one line ("Resolved", the author and the first line) with a Show button that says what it opens; resolving and reopening are announced. A body is plain text with its line breaks kept; the `body` slot can render something richer. `labels`: `reply`, `resolve`, `reopen`, `resolved`, `show`, `hide`, `composer`, `replyComposer`, `submit`, `sendReply`, `cancel`, `empty`, `resolvedNotice`, `reopenedNotice` and `replies`.

## DiffView

`before`, `after`, `mode` (`unified | split`), `context` (`3`; `null` shows every line), `label` (`Changes`), `beforeLabel` (`Before`), `afterLabel` (`After`), `wrap`, `labels`, `class`.

The difference between two texts, line by line, by the longest common subsequence after trimming the shared start and end. Past four million compared cells, the middle of two long texts is shown as replaced instead of compared. Unified lists removals before additions with the old and new line numbers; split puts the old text beside the new, each removal facing the addition that replaced it. A changed line carries a + or - mark and a visually hidden "added" or "removed", so the change is never colour alone; the caption gives the counts in words. Unchanged runs longer than twice `context` fold behind a button that says how many lines it hides. The text stays left to right in every language, like `CodeBlock`, and long lines scroll inside a focusable region (`wrap` breaks them instead). `labels`: `added`, `removed`, `oldLine`, `newLine`, `change`, `text`, `noChanges`, `summary(added, removed)` and `unchanged(count)`.

## Prose

A reading column for Markdown or article content: 70ch measure, 14/1.7 body, headings, lists, links, inline code, code blocks, blockquotes, rules, tables and images in the kit's tokens. Slot: default; `class` for the wrapper. The component owns the rhythm, the product owns the words.

## TableOfContents

`items` (`{ id, label, level }[]`) or `container` (an element or a selector), `levels` (`[2, 3]`), `label` (`On this page`), `offset` (`80`, px), `collapse` (`auto | always | never`), `current` (the marked id, bindable), `class`. Method: `refresh()`.

The sections of a page in a `nav` named by `label`. With `container`, the headings at `levels` inside it are collected; a heading without an id is given one from its words (`sub-part`, then `sub-part-2`), so the link can be shared. Deeper levels are indented. The section whose heading has passed the reading line (the top of the window less `offset`, the height of a sticky header) is marked with `aria-current="location"`; at the bottom of the page the last one is, since a short final section never reaches the line, and above the first heading nothing is. An IntersectionObserver and the scroll event share one measurement per frame.

A link scrolls the heading to just under `offset` (smoothly unless reduced motion is asked for), pushes its hash as a link does, and moves focus to the heading, giving it `tabindex="-1"` if it has none, so a keyboard and a screen reader carry on from there. A collected heading also gets `scroll-margin-top` equal to `offset` unless it has one, so a page opened at its hash does not hide it under a sticky header. With `collapse="auto"` a phone gets a button named `label` (`aria-expanded`) that shows the list, and choosing a section closes it; `always` keeps the button on every screen and `never` drops it. Call `refresh()` after the headings change; changing `items`, `container`, `levels` or `offset` refreshes on its own.

## Figure

`src`, `alt` (required), `srcset`, `sizes`, `width`, `height`, `ratio` (a CSS aspect ratio, `16 / 9`), `fit` (`cover | contain`), `caption`, `credit`, `placeholder` (a tiny image shown blurred), `loading` (`lazy`), `zoom`, `zoomLabel` (`Open picture`), `closeLabel`, `errorLabel` (`The picture could not be loaded`), `class`. Slot: `caption`.

A picture in a text with a caption and a credit. With `ratio`, or `width` and `height`, the box keeps the picture's proportions before it loads, so the text does not jump; meanwhile it shows a `Skeleton`, or `placeholder` blurred. The picture loads lazily, decodes asynchronously and fades in once loaded; a picture already in the cache shows at once. Its size is set inline, because a text style such as `Prose` sets `height: auto` on every image.

`alt` describes the picture to someone who cannot see it. An empty `alt` marks a decorative picture, which a screen reader skips: use it only when the caption or the text already says everything. Leaving `alt` out logs a warning outside production. A picture that fails to load shows `errorLabel` and keeps `alt` as its name. `zoom` makes the picture a button named "`zoomLabel`: alt" that opens it in a `Lightbox`.

## Footnotes and FootnoteRef

`Footnotes`: `notes` (`{ [id]: text }`), `heading` (`Notes`), `headingLevel` (`2`), `preview`, `refLabel(n)` (`Footnote n`), `backLabel(n, occurrence, total)` (`Back to reference n`, with the occurrence when a note has several), `class`. Slot: default, the text. `FootnoteRef`: `id`, `note`, `class`.

```svelte
<Footnotes notes={{ survey: 'The 1970 survey, page 12.' }} preview>
  <p>Most beds were dug by hand<FootnoteRef id="survey" />.</p>
  <p>Rain came late<FootnoteRef note="Records start in 1950." />.</p>
</Footnotes>
```

`Footnotes` wraps the text and puts a numbered list of notes at its end, in a section named by `heading`. A `FootnoteRef` carries its note in `note`, or names one in `notes` with `id`; references with the same `id` share a note. Notes are numbered in the order of their first references in the text: once the references are in the page they are sorted by position, so one that appears later behind an `{#if}` takes the number its place gives it, and removing the last reference to a note renumbers the rest. Server-rendered markup is numbered the same way. The note shown on hover is a span, so a reference keeps its paragraph whole when the page is rendered on the server. The reference is a raised link named "Footnote 3", and its markup hugs, so no space appears before the punctuation after it. Each note links back to every reference to it, and the note jumped to is marked. With `preview`, a reference opens its note in a `HoverCard` on hover and keyboard focus and is described by it; the list always holds the text. A `FootnoteRef` outside a `Footnotes`, or with neither `note` nor `id`, renders nothing.

## ArticleMeta

`author` (`{ name, avatar?, href? }`), `published`, `updated` (a Date, an ISO string or a timestamp), `locale`, `relative`, `minutes`, `words`, `text`, `wordsPerMinute` (`230`), `tags` (strings or `{ label, href }`), `updatedLabel` (`Updated`), `readingLabel(n)` (`n min read`), `tagsLabel` (`Tags`), `class`.

The line under an article's title. Dates are `<time>` elements written in `locale` (long style), or with `relative` read as "3 days ago" with the exact moment in the title; `updated` shows only when it falls on another day than `published`. A bare `YYYY-MM-DD` is a calendar date and is written as that day in every time zone, with `datetime="YYYY-MM-DD"`; a full timestamp is a moment, written in the reader's time zone with its exact instant in `datetime`. The reading time is `minutes`, or is counted from `words` or `text` and rounded up. Dots between the parts are drawn, not written, and the tags take their own row, a list named by `tagsLabel` in which a tag with `href` is a link. Dates take their direction from their own words and the reading time is isolated, so the line reads in order in right-to-left text.

## Container

`as` (`div`), `size` (`sm | md | lg | xl | full`), `padded` (`true`), `class`. A centred page column with the kit's gutters; `size` is the maximum measure. It is a layout primitive, so pass `as="main"` when it is the page.

## Stack

`as`, `direction` (`column | row`), `gap` (`none | xs | sm | md | lg | xl`), `align` (`start | center | end | stretch | baseline`), `justify` (`start | center | end | between`), `wrap` (`false`), `class`. A one-dimensional flex; the gap comes from the spacing scale.

## Grid

`as`, `columns` (1–12, `2`), `gap` (`none | sm | md | lg | xl`), `min` (a CSS length), `class`. With `columns` the tracks are equal; with `min` the tracks auto-fit, so the number of columns follows the space instead of a breakpoint.

## Section

`as` (`section`), `spacing` (`none | sm | md | lg | xl`), `class`. Vertical rhythm only; put `PageHeader` inside when the section needs a heading.

## Separator

`orientation` (`horizontal | vertical`), `decorative` (`true`), `class`. Decorative is `aria-hidden`; `decorative={false}` renders `role="separator"` with the orientation. The line is one hairline in `--ui-line`.

## Stepper

| Prop          | Type                                       | Default         |
| ------------- | ------------------------------------------ | --------------- |
| `steps`       | `{ id, label, description?, disabled? }[]` | `[]`            |
| `value`       | string                                     | `''` (bindable) |
| `orientation` | `horizontal \| vertical`                   | `horizontal`    |
| `clickable`   | boolean                                    | `false`         |
| `label`       | string                                     | `''`            |
| `class`       | string                                     | `''`            |

Event: `change` with the step id when `clickable`. The current step has `aria-current="step"`; earlier steps get a check. A horizontal stepper becomes a vertical list on a phone.

## NavItem

`href`, `active`, `disabled`, `label`, `class`. Slots: `icon`, default, `trailing`. With `href` it is a link (`aria-current="page"` when active); without it, a button. The active row takes `bg-surface` and ink; the rest stay soft.

## List

`items` (`{ id?, label, description?, meta?, href? }[]`), `divided` (`true`), `compact` (`false`), `class`. Slots: `icon`, default, `meta`, each receiving `item`. A row with `href` is a link; otherwise it is a div. The default slot replaces the label for arbitrary row content; the description and meta still render.

## DescriptionList

`items` (`{ term, description }[]`), `layout` (`stacked | inline`), `class`. `stacked` puts the term above the description; `inline` puts the term in a narrow left column from `sm` up. The markup is a real `<dl>`.

## Portal

`target` (a selector or an element; `document.body` by default), `class`. The default slot is moved into the target after mount and moved back out on destroy; the target can change. Use it for overlays that must leave a parent's overflow or stacking context.

## FocusTrap

`active` (`true`), `initialFocus` (an element), `returnFocus` (`true`), `class`. Keeps Tab inside the region while active, starts on `initialFocus` or the first control, and restores the previous focus when released or destroyed. It is a utility, not a dialog: the owner still handles Escape, the backdrop and the close.

## Sidebar

`as` (`aside`), `label`, `width` (`16rem`), `scroll` (`true`), `bordered` (`true`), `class`. A labelled shell that owns its scroll and the one vertical border; a host that manages its own scroll and border passes `scroll={false}` and `bordered={false}`. The content is `SidebarSection` groups and `SidebarItem` rows; the component knows nothing about notes.

## SidebarSection

`title`, `count`, `collapsible` (`false`), `open` (`true`, bindable), `level` (`2`), `toggleTestid`, `bodyTestid`, `class`. Slots: `actions`, default. A collapsible section announces `aria-expanded` and hides its body when closed. `count` is the quiet number after the title.

## SidebarItem

`href`, `active`, `disabled`, `depth` (`0`), `label`, `style`, `class`. Slots: `icon`, default, `trailing`. A link when `href` is set, a button otherwise; `depth` indents a tree row from the reading start (`padding-inline-start`). The active row takes the surface.

## TagInput

`tags` (bindable string array), `suggestions`, `label`, `ariaLabel`, `placeholder`, `hint`, `removeLabel` (string or `(tag) => string`), `prefix`, `testid`, `suggestionsTestid`, `commitOnBlur`, `disabled`, `max` (`0` = no limit), `name`, `id`, `class`. With `name`, one hidden input per tag is sent with a form. Enter or a comma adds a tag, Backspace in an empty field removes the last, and suggestions narrow as the person types. Event: `change` with the next array.

Also `inputEl` (the native input). Focus that moves to a suggestion stays inside; leaving the whole field commits typed text without pulling focus back.

## NavigationMenu

`items` (links `{ label, href }` and groups), `current` (the href of this page), `label` (`Main`), `collapseBelow` (`sm | md | lg`, `md`), `menuLabel` (`Menu`), `drawerTitle` (`Menu`), `closeLabel`, `hoverDelay` (`120` ms), `class`. Slots: `logo`, `actions`, `featured` (with `item`). Events: `open` with `{ index, item }`, `navigate` with `{ link }`.

A site header's navigation. A group with `children` (`{ label, href, description? }[]`) opens a dropdown; a group with `columns` (`{ heading, links }[]`) opens a mega-menu across the nav, with the `featured` slot beside the columns when the group sets `featured`. It is the WAI-ARIA disclosure navigation pattern, not a menu: groups are buttons with `aria-expanded` and `aria-controls`, links stay links and keep Tab, and `current` gives its link `aria-current="page"` and marks its group. Left and Right (in the reading direction), Home and End move along the top; Down opens a group at its first link, Up and Down move through it, and Escape closes it with focus back on its button. Focus leaving a group or a press outside closes it. Groups open on click; with a fine pointer they also open on hover after `hoverDelay`. A click on a group a hover opened, or focus moving into its panel, pins it: it then stays open while the pointer wanders, and a hover-opened panel never closes while focus is inside it. A dropdown near the far edge opens toward the start, so it never scrolls the page sideways.

Below `collapseBelow` the top row folds behind a `menuLabel` button that opens a `Drawer` (from the end side) with the same tree, groups as disclosures and the current one open.

## SiteFooter

`columns` (`{ heading, links: { label, href }[] }[]`), `legal` (text, or the `legal` slot), `legalLinks`, `legalLabel` (`Legal`), `headingLevel` (`2`), `class`. Slots: `brand`, `newsletter`, `legal`.

A site's footer in a `<footer>` landmark. Each column is a nav named by its heading, so a screen reader can jump to it; the legal links are a nav named `legalLabel`. Columns stack two across on a phone.

## AnnouncementBar

`message` (or the default slot), `href` and `linkLabel`, `tone` (`neutral | inverse | accent | success | warning | danger`), `dismissible`, `dismissLabel` (`Dismiss announcement`), `label` (`Announcement`), `id`, `storageKey`, `toneLabels`, `visible` (bindable), `class`. Event: `dismiss` with `{ id }`.

A slim region above a site's header. A status tone adds a dot and a word ("New: …"), so the tone is not colour alone, and the text keeps the page colours, which hold their contrast in every theme; `inverse` swaps to ink on the page colour. With `id` and `storageKey`, a dismissal is kept in localStorage under that key and the bar stays away on later visits, while a new `id` shows again; unreadable or blocked storage is ignored. It leaves by collapsing its own height, and it renders once mounted in the browser, so a server-rendered page never flashes a bar the stored dismissal hides.

## CookieConsent

`categories` (`{ id, label, description?, required? }[]`; necessary, analytics and marketing by default), `choices` (bindable `{ [id]: boolean }`), `open` (bindable), `storageKey`, `fixed` (`true`), `title`, `message` (or the default slot), `acceptLabel`, `rejectLabel`, `chooseLabel`, `saveLabel`, `settingsTitle`, `settingsDescription`, `requiredLabel`, `returnFocus` (an element or selector), `class`. Event: `change` with `{ choices, method }` (`accept | reject | save`). Method: `openSettings()`.

A cookie banner that is a region at the foot of the window (with the safe-area inset), never a modal: it does not take focus on load and is announced politely once. Accept all and Reject all are one click each and share a style, so refusing is as easy as agreeing; `chooseLabel` opens a dialog with a switch per category, a required one on and locked. With `storageKey` the decision and its time are kept in localStorage and the banner stays away on later visits. `openSettings()` reopens the dialog from a "Cookie settings" link. Set `fixed` to `false` to place the banner yourself.

When a decision removes the control that had focus (a banner button, or the Choose button the closing dialog returns to), focus goes to `returnFocus`, else to what had it before the banner, else to the page's `main` (given `tabindex="-1"` if it has none), else to the page's first focusable control. An invalid `returnFocus` selector is skipped. Storage is read inside a try, so blocked cookies or a sandboxed frame only mean the decision is not remembered, and a stored record without a choices object is ignored. The banner renders once mounted in the browser, so a server-rendered page never flashes it before the stored decision hides it.

## TopBar

The navigation bar of a phone screen. It pads itself with `--ui-safe-top`, so it sits under a notch.

| Prop        | Type    | Default | Notes                                |
| ----------- | ------- | ------- | ------------------------------------ |
| `title`     | string  | `''`    | The default slot replaces it         |
| `subtitle`  | string  | `''`    | A small line under the title         |
| `back`      | boolean | `false` | Shows the back control; fires `back` |
| `backLabel` | string  | `Back`  | Accessible name of the back control  |
| `sticky`    | boolean | `true`  | Sticks to the top of its scroll area |
| `bordered`  | boolean | `true`  | A line under the bar                 |
| `class`     | string  | `''`    |                                      |

Slots: default (the title), `leading` (replaces the back control), `actions`. Event: `back`.

## BottomNav

The tab bar at the foot of a phone screen: three to five destinations. It pads itself with `--ui-safe-bottom`.

| Prop    | Type    | Default | Notes                                                          |
| ------- | ------- | ------- | -------------------------------------------------------------- |
| `items` | array   | `[]`    | `{ id, label, href?, badge?, disabled? }`; `href` makes a link |
| `value` | string  | `''`    | The current id (bindable); `aria-current="page"` marks it      |
| `label` | string  | `Main`  | `aria-label` of the `nav`                                      |
| `fixed` | boolean | `true`  | Fixed to the screen bottom; `false` for an in-flow bar         |
| `class` | string  | `''`    |                                                                |

Slot: `icon` (receives `item` and `active`). Event: `change` (detail is the id).

## SwipeRow

`startActions` and `endActions` (`{ value, label, tone?, icon? }[]`, tone `neutral | accent | danger`), `open` (`null | start | end`, bindable), `fullSwipe` (`true`), `actionWidth` (`76`), `moreLabel` (`More actions`), `disabled`, `surfaceClass` (`bg-canvas`), `class`. Events: `action` with `{ value, side }`, `open` with `{ side }`, `close`.

A row with actions behind it. Dragging the row towards the end uncovers the start actions, towards the start the end actions, so the sides mirror in right-to-left text. On release the row snaps open when it has travelled half of the actions' width and shut otherwise; with `fullSwipe`, a drag past 60% of the row runs the side's first action, which sits at the outer edge. A drag counts only once it is clearly sideways, so a vertical finger still scrolls the list (`touch-action: pan-y`); a mouse and a pen drag as well. A press on an open row, a press elsewhere or Escape closes it, and the row's own link or button does not fire for that press.

A swipe is never the only way: every action is also in a "More actions" menu at the end of the row, always shown with a fine pointer and visually hidden until it takes focus on a touch screen, so a keyboard and a screen reader reach it. The actions behind a closed row are hidden from both. The default slot is the row, typically a `ListRow`; `surfaceClass` is its background, which has to be opaque to cover the actions. The row settles on the kit's curve, and reduced motion turns the settle into a jump.

## PullToRefresh

`refreshing` (bindable), `onRefresh` (a function returning a promise), `threshold` (`64`), `max` (`120`), `height` (a CSS length), `label`, `pullLabel` (`Pull to refresh`), `releaseLabel` (`Release to refresh`), `refreshingLabel` (`Refreshing`), `doneLabel` (`Updated`), `disabled`, `windowScroll`, `class`. Event: `refresh`. Method: `refresh()`.

A scrolling box whose top, pulled down with a finger past `threshold` and let go, refreshes the content. The pull follows the finger less and less and never passes `max`; a Spinner holds the place while `refreshing` is true, the box is `aria-busy`, and a polite live region says `refreshingLabel` and then `doneLabel`. The host answers `refresh` and sets `refreshing` back to false, or passes `onRefresh` and the box waits for its promise. Only touch pulls: a mouse or a trackpad scrolls as always, and the box sets `overscroll-behavior-y: contain` so the browser's own pull-to-refresh and bounce stay out of the way. A pull is a gesture, so give a person a button that calls `refresh()` as well. With `label` the box is a named, focusable region a keyboard can scroll.

With `windowScroll` the page scrolls itself and there is no box: the component wraps the page content, watches the window at its top (a scrolled-down page never pulls), moves the content down with the finger, and holds the browser's own pull back on the root element while mounted. Use it when the window is the scroller and the host restores the scroll place itself.

## SwipeDeck

`items`, `threshold` (`92`), `flyMs` (`220`), `label`, `disabled`, `class`. Slot `card` with `item`, `index`, `offset`, `lift`, `front`, `flying`. Event: `action` with `{ direction, item, index }` when the front card has flown off. Method: `act('left' | 'right')`.

A deck of cards, one on top of the other; only the first two render. The front card pulls sideways — recognised only from 14 px and only when clearly horizontal, with `touch-action: pan-y` leaving vertical scrolling to the card — tilts a little as it goes, and the card behind rises and grows with the pull: `lift` runs 0 to 1 across the threshold and is also the `--lift` custom property on the root, so the card behind can fade its own content in (it is `inert` and hidden from assistive tech). Past `threshold` the card flies off over `flyMs` and `action` fires; short of it, it springs back. The host removes the item on `action`; if it does not, the card comes back. `act()` flies the front card the same way, for the buttons under the deck. The slot receives `offset` in px while pulling, so a card can stamp a word on the side that stays in sight. Touch only: a mouse already has the buttons. Giving the deck a height is the host's (`class`); the cards fill it.

## CollapsingHeader

`title`, `subtitle`, `back`, `backLabel` (`Back`), `scrollTarget` (an element, or `null` for the page), `collapsed` (bound out), `bordered` (`true`), `class` (on the bar). Event: `back`. Slots: default (the large title), `leading`, `actions`, `below`.

The top of a phone screen: a compact bar that sticks to the top with the safe-area insets, over a large title that scrolls with the content. The bar's small title and its hairline appear only once the large title has scrolled under the bar, so the name is never shown twice. The large title is the screen's one heading (`h1`); the small one repeats it for the eye and is hidden from assistive tech. It has no wrapper, so the bar stays up for the whole of its scrolling parent; put it first in the page or in the box passed as `scrollTarget`. The `below` slot (a search field) sits under the large title and scrolls away with it. The small title fades on the kit's timing, and reduced motion turns the fade into a cut.

## BottomSheet

A dialog that rises from the bottom edge. Focus is held, the page does not scroll, Escape and the backdrop close it, and a drag down on the handle past `dismissDistance` closes it.

| Prop              | Type                   | Default | Notes                                         |
| ----------------- | ---------------------- | ------- | --------------------------------------------- |
| `open`            | boolean                | `false` | Bindable                                      |
| `title`           | string                 | `''`    | Names the dialog                              |
| `description`     | string                 | `''`    |                                               |
| `snap`            | `auto \| half \| full` | `auto`  | Content up to 85% of the screen, 50%, or full |
| `closeLabel`      | string                 | `Close` | Name of the backdrop button                   |
| `closeOnBackdrop` | boolean                | `true`  |                                               |
| `closeOnEscape`   | boolean                | `true`  |                                               |
| `dismissDistance` | number                 | `96`    | Pixels of drag that close the sheet           |

Slots: default, `footer`. Event: `close`.

## ListRow

One touch row, at least 44px tall. An anchor when `href` is set, a button otherwise.

| Prop          | Type    | Default | Notes                        |
| ------------- | ------- | ------- | ---------------------------- |
| `title`       | string  | `''`    | The default slot replaces it |
| `description` | string  | `''`    | A second line                |
| `value`       | string  | `''`    | Quiet text on the right      |
| `href`        | string  | `''`    |                              |
| `navigates`   | boolean | `false` | Draws a chevron              |
| `danger`      | boolean | `false` | Destructive colour           |
| `disabled`    | boolean | `false` |                              |
| `class`       | string  | `''`    |                              |

Slots: default, `icon`, `trailing`, `below`. Event: `click`. The `icon` slot is drawn at its own size (an `Avatar`, not only a 20px glyph); `below` sits under the text column, for a progress bar or a second line that must wrap instead of truncating.

## Fab

A floating pill with a word, fixed above the bottom edge and the home indicator.

| Prop       | Type                      | Default | Notes                                            |
| ---------- | ------------------------- | ------- | ------------------------------------------------ |
| `label`    | string                    | `''`    | The default slot replaces it                     |
| `position` | `left \| center \| right` | `right` |                                                  |
| `lift`     | boolean                   | `false` | Adds the bar height, to clear a `BottomNav`      |
| `fixed`    | boolean                   | `true`  | `false` pins it to the nearest positioned parent |
| `disabled` | boolean                   | `false` |                                                  |
| `class`    | string                    | `''`    |                                                  |

Slots: default, `icon`. Event: `click`.

Also `type` (`'button'`).

## MindMap

One idea in the middle and its branches around it, drawn in SVG. It is a WAI-ARIA tree: one node is in the tab order, arrows move between nodes, Enter or Space folds a branch, Home returns to the root. Drag the background to pan; Ctrl or Cmd with the wheel zooms.

| Prop           | Type                       | Default       | Notes                                            |
| -------------- | -------------------------- | ------------- | ------------------------------------------------ |
| `root`         | `{ id, label, children? }` | `null`        | The tree; ids are unique strings                 |
| `value`        | string                     | `''`          | Selected id (bindable)                           |
| `collapsed`    | string[]                   | `[]`          | Ids of folded branches (bindable)                |
| `direction`    | `right \| both`            | `right`       | `both` splits the root's children onto two sides |
| `label`        | string                     | `Mind map`    | `aria-label` of the tree                         |
| `height`       | string                     | `28rem`       | CSS height of the frame                          |
| `zoomInLabel`  | string                     | `Zoom in`     | Names of the three corner buttons                |
| `zoomOutLabel` | string                     | `Zoom out`    |                                                  |
| `fitLabel`     | string                     | `Fit to view` |                                                  |
| `class`        | string                     | `''`          |                                                  |

Events: `select` (detail is the id), `toggle` (detail is `{ id, collapsed }`).

`layoutMindMap(root, { collapsed, direction, rowGap, colGap, nodeHeight, measure })` is exported for a host that draws its own map: it returns `{ nodes, links, bounds }` with positioned boxes and cubic link paths.

## DeviceFrame

A device around a screen, for previewing a layout at the size of a profile. The screen has the exact CSS-pixel size and carries `data-profile`; the frame scales down to the width it is given and to `maxHeight`.

| Prop        | Type                                                        | Default  | Notes                                 |
| ----------- | ----------------------------------------------------------- | -------- | ------------------------------------- |
| `profile`   | `desktop \| laptop \| tablet \| iphone \| android \| watch` | `iphone` | Unknown values fall back to `iphone`  |
| `label`     | string                                                      | profile  | `aria-label` of the frame             |
| `maxHeight` | number                                                      | `620`    | Pixels; a phone is taller than a page |
| `class`     | string                                                      | `''`     |                                       |

Slot: default (the screen). Use `fixed={false}` on `Fab` and `BottomNav` inside it.

## Profiles

`profiles` (from `@monos/ui` or `@monos/ui/profiles`) maps each id to `{ name, width, height, input, bar, touch, safe, shape }`. `styles/profiles.css` turns `data-profile` into tokens:

| Profile   | Screen (px) | `--ui-bar-height` | `--ui-control-touch` |
| --------- | ----------- | ----------------- | -------------------- |
| `desktop` | 1280 x 800  | 3rem              | 2.25rem              |
| `laptop`  | 1024 x 640  | 3rem              | 2.25rem              |
| `tablet`  | 768 x 1024  | 3.5rem            | 2.75rem              |
| `iphone`  | 390 x 844   | 2.75rem           | 2.75rem              |
| `android` | 412 x 892   | 3.5rem            | 3rem                 |
| `watch`   | 198 x 242   | 2.25rem           | 2.5rem               |

On the watch, anything marked `ui-wide-only` (a bar subtitle, its actions, a tab label) is hidden.

## FontPicker

One card per typeface, each set in its own face; a radio group. The kit ships `mono` (Medeo Mono, the default), `sans` (Medeo Sans) and `pixel` (Medeo Pixel, a display face), all with Latin and Cyrillic.

| Prop       | Type                                      | Default           | Notes                                                |
| ---------- | ----------------------------------------- | ----------------- | ---------------------------------------------------- |
| `value`    | string                                    | `mono`            | Selected face id (bindable)                          |
| `options`  | `{ id, name, category, note?, family }[]` | the three faces   | A host adds its own, with its own `[data-font]` rule |
| `label`    | string                                    | `Typeface`        | Legend of the group                                  |
| `sample`   | string                                    | pangram, Cyrillic | Line set in each face                                |
| `apply`    | boolean                                   | `false`           | Also sets `data-font` on the root                    |
| `disabled` | boolean                                   | `false`           |                                                      |
| `class`    | string                                    | `''`              |                                                      |

Event: `change` with `{ value, option }`. `data-font` sets `--ui-font`; load the faces with `@monos/ui/fonts.css` (already in `styles.css`).

## CommandPalette

`open` (bindable), `items` (`{ value, label, group?, hint?, icon?, shortcut?, keywords?, disabled? }[]`), `label`, `placeholder`, `emptyLabel`, `hotkey` (`'mod+k'`; `''` leaves the key to the host), `closeOnSelect`, `query` (bindable), `limit`, `closeLabel`, `escapeLabel`, `resultsLabel`, `countLabel(count)`, slot `footer`. Event: `select` with the item, `close`.

The field is a combobox and keeps focus; the active row is named by `aria-activedescendant`. Matching is loose (`tgsb` finds Toggle sidebar) and the matched letters are marked. The number of results, or `emptyLabel`, is announced in a polite live region. Ctrl+Home/End jump; Escape closes the palette without closing a dialog under it; Tab stays inside, so the `footer` is for hints, not controls. `shortcut` is written as `mod+shift+p` and drawn with the platform's symbols. On a phone the panel sits at the top of the screen, clear of the keyboard.

Also `keyLabels`, renaming key caps for another keyboard language (`{ ctrl: 'Strg' }`).

## ContextMenu

`items` (`{ value, label, icon?, shortcut?, checked?, danger?, disabled?, items?, separator?, heading? }[]`), `label`, `disabled`, `longPress` (ms, `500`). Default slot is the area that answers. Events: `open` with `{ target }` (the element clicked, so one menu can serve a list), `select` with the item, `close`.

Opens on a right click, a held finger, Shift+F10 or the Menu key, and leaves the page's overflow through the body. An item with `items` opens a submenu to the side by hover, Enter or ArrowRight; on a screen under 640px it takes the parent's place with a back row. The panel measures itself after opening and stays inside the window.

Also `keyLabels`, as on `CommandPalette`. A menu closed by the window (blur, resize, a scroll) still returns focus.

## TreeView

`items` (`{ id, label, children?, icon?, meta?, disabled? }[]`), `expanded` (ids, bindable), `selected` (id, bindable), `label`, `indent` (px), `guides`, `density` (`comfortable | compact`). Default slot receives `node`, `depth`, `expanded`, `selected`. Events: `select`, `toggle` with `{ node, expanded }`.

One tab stop. Up/Down walk the visible rows; Left and Right follow the reading direction, so in left-to-right text Right opens or steps in and Left closes or steps to the parent, and in `dir="rtl"` the two swap. Home/End, Enter or Space select, `*` opens every sibling, typed letters jump. The indent is `padding-inline-start`, so a nested row steps in from the reading start.

## SplitPane

`size` (percent of the first pane, bindable), `defaultSize`, `min`, `max`, `step`, `orientation` (`horizontal | vertical`), `collapsible`, `stackBelow` (px), `stacked` (read-only, bindable), `label` (name it after the first pane), `disabled`. Slots `start` and `end`. Events: `resize` while dragging, `change` when done.

The handle is a WAI-ARIA window splitter with `aria-controls` on the first pane: arrows move it, Shift ten times as far, Home goes to `min` (or collapses with `collapsible`) and End to `max`, Enter collapses and restores, a double click returns to `defaultSize`. Under a finger the handle is wider, always shows its grip and does not scroll the page. Below `stackBelow` the panes stack.

## Price

`amount`, `currency` (ISO code, `USD`), `locale`, `compareAt`, `size` (`sm | md | lg`), `fractionDigits`, `showDiscount` (`true`), `nowLabel` (`Now`), `wasLabel` (`was`), `discountLabel(percent)` (`−20%`), `class`.

An amount in the locale's currency format; an unknown code falls back to a plain number with two decimals. With `compareAt` above `amount` it is a sale: the old price is struck through, the discount badge shows the rounded percentage, and the two amounts carry `nowLabel` and `wasLabel` as screen-reader text, because a strike is not read out. Every amount is isolated, so right-to-left text never moves a currency sign or a minus to the wrong side.

## ProductCard

`title`, `href`, `image`, `imageAlt` (`''`), `ratio` (`1 / 1`), `description`, `price`, `compareAt`, `currency`, `locale`, `rating`, `ratingMax` (`5`), `ratingCount`, `countLabel(count)` (`128 reviews`), `badge`, `layout` (`vertical | horizontal`), `headingLevel` (`3`), `class`. Slots: default (after the rating), `actions`, `media` (replaces the picture).

A product in a grid or a cart. With `href` the name is the card's only link and stretches over the whole card, so a click anywhere opens the product and a screen reader hears one link named by the product; controls in `actions` sit above that link and keep their own clicks. The focus ring is drawn around the card. The picture loads lazily in a box of `ratio`, so the grid does not jump; `imageAlt` is empty by default because the name already says what it is. `rating` draws a read-only `Rating` with the count spoken through `countLabel`. A horizontal card puts a fixed-width picture at the start, for a cart row or a list.

## MaskedField

`value` (raw characters or `null`, bindable), `mask`, `currency`, `locale`, `label`, `hint`, `error`, `placeholder` (from the mask), `placeholderChar` (`_`), `inputmode` (from the mask), `autocomplete`, `size`, `variant` (`underline | boxed`), `disabled`, `required`, `complete` (bindable, read-only), `id`, `name`, `class`. Events: `input` and `change` with the value, `complete` with the value once every slot is filled.

A field that writes its own separators. In `mask`, `9` takes a digit, `a` a letter, `*` either, and a backslash makes the next character literal; every other character is written by the field once a slot after it is filled. `value` holds only the typed characters (`9161234567` for `+7 (999) 999-99-99`), and `name` sends them with a form. The caret stays where it belongs when typing, deleting or inserting in the middle, and Backspace over a separator removes the character before it. A paste or an autofill is read against the mask, so `+7 916 123-45-67`, `79161234567` and `9161234567` all land the same, while a 7 typed first is still a digit. A host value is cut to what the mask holds. The input is `dir="ltr"`, like a phone number in any language.

With `currency` (an ISO code) it takes an amount instead: it edits plain digits with either decimal mark (`1.234,5`, `1,234.5`) and shows the locale's currency format once it loses focus; `value` is a number, or `null` for an empty or unreadable entry.

## QuantityStepper

`value` (`1`, bindable), `min` (`1`), `max` (`99`), `step` (`1`), `label` (`Quantity`), `showLabel`, `decrementLabel`, `incrementLabel`, `size` (`sm | md`), `repeat` (`true`), `disabled`, `id`, `name`, `class`. Event: `change`.

A compact "− 1 +" for a cart row. The number is a WAI-ARIA spinbutton: ArrowUp/Down step, PageUp/PageDown ten steps, Home/End the bounds; only digits can be typed, and they are read, rounded to the step and clamped on blur or Enter. The buttons are out of the tab order, as the pattern asks, repeat while held unless `repeat` is off, and are disabled at the bounds. `label` is spoken unless `showLabel` makes it visible. On a touch screen the buttons grow to 44px.

## VariantPicker

`options` (`{ value, label, swatch?, available? }[]`), `value` (bindable), `label`, `kind` (`auto | swatch | text`), `showSelected` (`true`), `unavailableLabel` (`unavailable`), `size` (`sm | md`), `disabled`, `name`, `class`. Event: `change`.

A choice of colour, size or material as a WAI-ARIA radiogroup with one tab stop. Arrows move in the reading direction and choose as they go, Home and End go to the ends, Space or Enter choose. With swatches (any option has `swatch`, a CSS colour from the product's data) the options are round chips with a hairline edge; otherwise they are text chips. An option with `available: false` is struck through, `aria-disabled` and named with `unavailableLabel`; it can be reached, so a person learns it is sold out, but not chosen. The label shows the chosen name after it ("Colour: Moss"). `name` sends the value with a form.

## NumberField

`value` (number or `null`, bindable), `min`, `max`, `step`, `label`, `hint`, `error`, `unit`, `placeholder`, `locale`, `format` (`Intl.NumberFormat` options), `size`, `variant` (`underline`, the default, or `boxed`), `decrementLabel`, `incrementLabel`, `disabled`, `required`, `id`, `name`. Event: `change`.

A spinbutton. ArrowUp/Down step, Shift or PageUp/PageDown ten steps, Home/End the bounds. Typing is free; the value is read, clamped and rounded to the step on blur or Enter, and an arrow starts from what was typed. Grouping and both decimal marks are understood (`1,234`, `1.234,5`, `0,5`). The buttons repeat while held and also step once on a click from a screen reader.

## Calendar

`mode` (`single | range`), `value` (ISO string, or `{ start, end }` in a range), `min`, `max`, `locale`, `firstDay`, `months` (1 or 2), `marks` (ISO dates with a dot), `markLabel` (said after a marked day), `isDisabled(iso)`, `label`, `previousLabel`, `nextLabel`, `month` (`YYYY-MM` shown first), slot `footer`. Events: `change`, `month`.

The WAI-ARIA date grid, with exactly one tab stop that follows the month on screen. A disabled day stays focusable (`aria-disabled`) so the arrows can pass it, but it cannot be chosen. Arrows by day and week, Home/End, PageUp/PageDown by month, Shift with them by year. In a range the span under the pointer is previewed before the end is chosen; a backwards end is ordered.

Also `startLabel`, `endLabel` and `inRangeLabel`, said after a day's name in a range. A day button carries `aria-pressed` for the real selection; the preview while a range is being picked is drawn but never reported as chosen. The tab stop always sits in a month on screen, also when the host sets `month`.

## Agenda

`events` (`{ id, title, start, end?, allDay?, tone?, description? }[]`), `from`, `to`, `showEmptyDays`, `today` (ISO date; the clock by default), `locale`, `label` (`Agenda`), `headingLevel` (`3`), `todayLabel` (`Today`), `allDayLabel` (`All day`), `emptyLabel`, `emptyDayLabel` (`Nothing scheduled`), `toneLabels`, `class`. Slot: `event` with `event`, `time` and `day`. Event: `select` with the event.

What is on, as a list grouped by day. `start` and `end` are ISO dates or local date-times, and an event is listed under the day it starts: all-day events first, then by time. Day headings come from `Intl` in `locale` and sit at `headingLevel`; today's heading carries `todayLabel` as a word. With `showEmptyDays` and both `from` and `to`, every day in the range is listed and an empty one says `emptyDayLabel`. `tone` (`neutral | accent | success | warning | danger`) colours a bar beside the event, and a toned event says its `toneLabels` word, as `Timeline` does. Each event is a button.

## SlotPicker

`slots` (`{ start, end?, available }[]`), `days` (ISO dates to show; from the slots by default), `value` (the chosen `start`, bindable), `label`, `name`, `locale`, `disabled`, `takenLabel` (`taken`), `emptyDayLabel` (`No times`), `class`. Event: `change` with the slot.

Choose a free time. Days stand side by side and wrap onto new rows on a narrow screen; each day is a named group of slot buttons. It is a WAI-ARIA radio group with one keyboard stop: Up and Down move within a day, Left and Right to the nearest free slot of the next day in the reading direction, Home and End to the first and last free slot; moving also chooses, as radios do. A taken slot (`available: false`) is disabled, skipped by the arrows, struck through and says `takenLabel`. A day listed in `days` without free slots says `emptyDayLabel`. With `name`, a hidden input sends the chosen start with a form.

## WeekView

`events` (`{ id, title, start, end, tone?, readonly? }[]`), `date` (the first day; today by default), `days` (`1` to `7`, `7`), `startHour` (`0`), `endHour` (`24`), `scrollToHour` (`8`), `step` (minutes, `15`), `hourHeight` (px, `48`), `height` (px, `560`), `editable` (`true`), `now` (the clock by default), `locale`, `label` (`Schedule`), `todayLabel`, `moveHint`, `describe(event, start, end)`, `class`. Events: `change` with `{ id, start, end }`, `select` with the event.

A week or a day of events laid out by time, scrolling inside a box `height` pixels tall that opens at `scrollToHour`; the day headings stay in view. Events are drawn in the day they start and clipped to the hours shown; events that overlap stand side by side. With `editable`, an event that is not `readonly` can be dragged to another time or day, and its bottom edge dragged to change its end, snapped to `step`. Each event is a button: Up and Down move it by `step`, Shift with Up or Down moves its end, Left and Right move it a day in the reading direction, and Enter dispatches `select` as a click does; a move stays inside the days and hours shown. Every move dispatches `change` with local `YYYY-MM-DDTHH:mm` strings and is said in a live region (`describe` builds the sentence). The host owns the events and writes the change back. Today's heading says `todayLabel`, and the current time is a line across today's column. Columns follow the reading direction. Creating an event is the host's: a button that adds one and passes it in.

## Gantt

`tasks` (`{ id, name, start, end, progress?, tone?, readonly? }[]`), `from`, `to` (a day either side of the tasks by default), `scale` (`day | week`), `dayWidth` (px; `32` by day, `14` by week), `today`, `editable` (`false`), `locale`, `label` (`Timeline`), `taskHeading` (`Task`), `listWidth` (px, `176`), `progressLabel(progress)` (`60% done`), `moveHint`, `describe(task, start, end)`, `class`. Events: `change` with `{ id, start, end }` as ISO dates, `select` with the task.

Tasks as rows with a bar from the start day to the end day, both included, and `progress` filled from the start. The task names stay in view at the start while a long range scrolls sideways inside its box. The bars are one keyboard stop: Up and Down go to the next task, Home and End to the first and last, Enter dispatches `select`; each bar says its name, its dates and `progressLabel`. With `editable`, a bar can be dragged to other days and its end edge dragged to change its length, and Left and Right move it a day in the reading direction, Shift with Left or Right moving its end. Every move dispatches `change` and is said in a live region. Today is a line across the rows. The axis follows the reading direction.

## DateRangePicker

`value` (`{ start, end }`, bindable), `label`, `placeholder`, `hint`, `error`, `min`, `max`, `locale`, `firstDay`, `presets` (`{ label, start, end }[]`), `marks`, `markLabel`, `clearable`, `clearLabel`, `panelLabel`, `previousLabel`, `nextLabel`, `separator`, `align`, `disabled`, `required`, `id`, `name`, `startName`, `endName`. Event: `change` once both ends are set. With `name` (or `startName`), two hidden inputs send the ISO ends with a form, named `startName` and `endName` or, by default, `<name>-start` and `<name>-end`.

Two months on a wide screen, one on a phone. The panel closes when the end is chosen and focus returns to the field, whose name is the label and the chosen range. A panel closed with only a start keeps the previous value.

Also `requiredLabel`. Focus goes to the grid when the panel opens; Clear keeps focus in the grid and is what Escape keeps afterwards.

## TimePicker

`value` (`HH:MM`, bindable), `label`, `placeholder`, `hint`, `error`, `step` (minutes), `min`, `max`, `locale`, `hour12`, `size`, `variant`, `listLabel`, `disabled`, `required`, `id`, `name`. Event: `change`.

A combobox. `9`, `930`, `9:30 pm` and `21.30` are all read, and so are the locale's own day periods and digits (`오후 9:30`, `下午9:30`, Arabic-Indic digits); the list opens on ArrowDown or a click at the nearest time. A typed minute wins over the list until an arrow is pressed.

## Toggle

`pressed` (bindable), `label`, `iconOnly`, `tooltipText`, `variant` (`ghost | outline`), `size`, `disabled`. Event: `change`. Exposed as `aria-pressed`; the name never changes.

## ToggleGroup

`options` (`{ value, label, icon?, disabled? }[]`), `value` (string, or array when `type="multiple"`), `type` (`single | multiple`), `allowEmpty`, `label`, `iconOnly`, `size`, `orientation`, `disabled`. Event: `change` with `{ value, option }`. One tab stop, arrows move.

## Toolbar

`label`, `orientation`, `variant` (`bar | plain`). Default slot. The WAI-ARIA toolbar: one tab stop, the first control, for every control inside, including the buttons of a nested ToggleGroup; arrows, Home and End move and skip disabled or hidden controls; a text field keeps its own arrow keys.

## CopyButton

`text` (string or function), `label`, `copiedLabel`, `failedLabel`, `iconOnly`, `size`, `variant`, `resetAfter`. Events: `copy`, `error`. The confirmation is announced through a polite live region. `copyText(text)` is exported for a host's own buttons.

## CodeBlock

`code`, `html` (pre-highlighted markup from a trusted highlighter), `language`, `filename`, `lineNumbers`, `highlight` (line numbers or `'3-5'` ranges, with `code`), `wrap`, `copyable`, `copyLabel`, `copiedLabel`, `maxHeight`, `label`, `codeLabel`. The kit ships no syntax engine. `html` is drawn whole, so tokens that span lines keep their style; copying takes its text. While the block scrolls it is a named, focusable region.

## ScrollArea

`orientation` (`vertical | horizontal | both`), `maxHeight`, `label`, `fade` (px). Native scrolling with a thin bar and a fade on any edge that still hides content. Focusable as a named region when it can scroll.

## HoverCard

`placement`, `align`, `openDelay` (`HOVER_DELAY`), `closeDelay`, `width` (`sm | md | lg`). Slots `trigger` and default. Opens on hover after the delay and at once on keyboard focus, stays open while the pointer is inside, closes on Escape. On focus its text describes the trigger through `aria-describedby`; Tab does not enter it, so links inside are a pointer convenience. Not shown on touch.

`placement` (`bottom | top | left | right`) is the preferred side, as on `Popover`. The card stays in the page while closed, hidden, so the trigger is described by it from the start; Escape closes the card alone. The card is a span, laid out as a block by its fixed position, so a hover card inside a paragraph survives server rendering; keep its content to phrasing elements (span, a, strong) when it sits in a paragraph. A card placed inside a `<p>` must hold only inline content, since block content splits the paragraph in server-rendered HTML. No space is left after the trigger, so punctuation can follow it.

## PinInput

`value` (bindable), `length` (6), `mask`, `type` (`numeric | alphanumeric`), `label`, `hint`, `error`, `disabled`, `autofocus`, `id`, `name`, `boxLabel(i, n)`. Events: `change`, `complete`. Paste fills from the box pasted into; the first box carries `autocomplete="one-time-code"`.

## ColorPicker

`value` (bindable), `swatches` (`{ value, label }[]`, any CSS colour the host supplies), `label`, `allowCustom`, `customLabel`, `pickLabel`, `areaLabel`, `hueLabel`, `hexLabel`, `eyedropperLabel`, `showName`, `disabled`, `size`, `name`, `id`. Event: `change` with `{ value, label, option }`. With `name`, a hidden input sends the colour value with a form. The swatches are a radiogroup with one tab stop. With `allowCustom`, a button after the group opens the kit's own colour panel in a popover (a saturation and brightness square and a hue strip, both sliders with arrow keys, a hex field, and an eyedropper where the browser has one); a chosen custom colour joins the group as one more radio.

The panel's labels are `saturationLabel`, `brightnessLabel`, `hueLabel`, `hexLabel`, `eyedropperLabel` and `areaValueText(saturation, brightness, hex)`. The square holds two real range inputs, one per axis, so a touch screen reader can adjust each; on a keyboard all four arrows move the square from one tab stop. The swatches and the panel keep their colours in high contrast.

## Timeline

`items` (`{ id, title, description?, time?, datetime?, tone?, icon? }[]`), `label`, `dense`, slot `item`. An ordered list; `datetime` puts the time in a `<time>` element. One unbroken line runs from the first dot to the last.

Also `toneLabels` (`{ success: 'Done', warning: 'Warning', danger: 'Problem' }`), a word said before a toned entry's title, so tone is not colour alone. The dots and the line take the system text colour in high contrast.

## Stat

`label`, `value`, `unit`, `delta`, `deltaUnit`, `deltaLabel`, `trend` (inferred from `delta`), `positive` (`up | down`), `spark` (numbers for a `Sparkline` in the delta's colour, `null` for a gap; hidden, since the text carries the numbers), `upWord`, `downWord`, `flatWord`, `formatDelta`. The change is spoken in words.

## LineChart

`labels` (the x axis), `series` (`{ name, values }[]`, one value per label, `null` for a gap), `label`, `labelsHeading`, `description`, `height` (`240`), `area`, `markers` (`auto | always | never`; auto draws them up to 30 labels), `min`, `max`, `format(value)`, `locale`, `legend` (`true`, shown from two series), `emptyLabel` (`No data`), `missingLabel` (`no value`), `class`. Event: `select` with `{ index, label }`.

A few series over the same labels, drawn in SVG. The chart is one keyboard stop with the slider role: arrows, Home, End and PageUp/PageDown step through the labels, starting from the latest, and `aria-valuetext` reads the label and every series' value there ("Mar: Created 48, Edited 128"); a missing value is said with `missingLabel`, never skipped. The same values show in a tooltip on hover and focus, and Enter or a click dispatches `select`. A visually hidden table, captioned by `label` and headed by `labelsHeading`, holds every number; the picture itself is hidden from assistive tech. Each series has a marker shape as well as a colour (WCAG 1.4.1), from the `--ui-chart-1` to `--ui-chart-6` tokens. `area` fills under each line and starts the value axis at zero; a plain line fits the axis to the data. The plot reads left to right in either direction; the legend follows the page.

## BarChart

The props of `LineChart` without `area` and `markers`, plus `orientation` (`vertical | horizontal`) and `stacked`. `height` defaults to `240`, or for a horizontal chart to the number of labels times 28px. Event: `select` with `{ index, label }`.

Several series stand side by side, or `stacked` into one bar per label, positives up from zero and negatives down. Bars always start at zero. Horizontal bars put the labels down the side and cut a long one with an ellipsis (the hidden table keeps it whole); there Up and Down step through the labels. The keyboard, tooltip, `select` and table work as in `LineChart`.

## DonutChart

`items` (`{ label, value }[]`), `label`, `labelsHeading`, `valueHeading` (`Value`), `shareHeading` (`Share`), `description`, `size` (`200`), `thickness` (`0.28`, of the radius), `centerLabel` (`Total`), `format(value)`, `locale`, `legend` (`true`), `emptyLabel`, `class`. Event: `select` with `{ index, item }`.

Parts of a whole as a ring with the total in the middle. A part under the pointer or the keyboard grows a little, its name, value and share replace the total in the middle, and its legend row stands out. One keyboard stop with the slider role, as in `LineChart`; `aria-valuetext` is "Reading: 9, 22.4%". Shares use the locale's percent format. Past six parts the colours repeat, so fold the tail into an "Other" item. A whole of zero shows `emptyLabel`.

## Heatmap

`rows` and `columns` (labels), `values` (`values[row][column]`, `null` for an empty cell), `label`, `description`, `min`, `max`, `format(value)`, `locale`, `cellSize` (`28`), `columnStep` (`1`), `lowLabel` (`Less`), `highLabel` (`More`), `missingLabel`, `emptyLabel`, `class`. Event: `select` with `{ row, column, value }`.

Values over two axes as shades of `--ui-chart-1`, mixed with transparency so the grid sits on any surface; the faintest value still reads as a filled cell, and an empty one is outlined. It is a table with the WAI-ARIA grid pattern: one keyboard stop, arrows between cells (Left and Right follow the reading direction), Home and End along the row, Ctrl+Home and Ctrl+End to the corners; Enter or a click dispatches `select`. Every cell holds its value as text, so a screen reader hears the row, the column and the value; a tooltip shows the same on hover and focus. `columnStep` draws every n-th column heading for a long run such as weeks; the others stay in the table for a screen reader. A wide grid scrolls sideways inside its box.

## ScatterChart

`series` (`{ name, points: { x, y, label? }[] }[]`), `label`, `description`, `height` (`280`), `xLabel`, `yLabel`, `xMin`, `xMax`, `yMin`, `yMax`, `xFormat(value)`, `format(value)` (for y), `locale`, `legend` (`true`, shown from two series), `r` (`4`, the marker radius), `seriesHeading` (`Series`), `pointHeading` (`Point`), `emptyLabel`, `class`. Event: `select` with `{ series, index, point }`, where `index` is the point's place in its series.

Points on two number axes. A point without two numbers is left out; both axes get round ends around the data and need not start at zero. One keyboard stop with the slider role, as in `LineChart`, stepping through the points from left to right (lower first on a shared x), starting from the leftmost; `aria-valuetext` is "Thesis draft, Notes: Words 1,320, Edits 21", with `x` and `y` standing in for missing axis names. The pointer picks the nearest point within 24px. Guides, a larger marker and a tooltip show the point under the pointer or the keyboard, and Enter or a click dispatches `select`. The hidden table lists every point under `seriesHeading`, `pointHeading` (only when a point has a label) and the two axis names. Each series has a marker shape as well as a colour. The plot reads left to right in either direction.

## Sparkline

`values` (numbers, `null` for a gap), `label`, `tone` (`accent | success | warning | danger | info | neutral | current`), `area`, `dot` (`true`, marks the last value), `extremes` (marks the highest and lowest), `width` (`6em`) and `height` (`1.5em`), each a number of pixels or a CSS length, `format(value)`, `locale`, `fromLabel` (`from`), `toLabel` (`to`), `lowLabel` (`low`), `highLabel` (`high`), `emptyLabel` (`No data`), `class`.

A trend the size of a word, with no axes, for a stat, a table cell, a list row or a sentence; the default size follows the text around it. It is one image named by `label` and a summary of the run: "Signups: from 12 to 18, low 9, high 20", one value alone, or `emptyLabel`. Without `label` it is decoration and hidden, for a place whose text already says the numbers (`Stat` draws it so). A gap breaks the line, a value alone between gaps is drawn as a dot, and a flat run sits mid-height. `current` takes the surrounding text colour.

## Rating

`value` (bindable), `max` (5), `readonly`, `allowHalf` (display only), `clearable`, `disabled`, `label`, `size`, `name`, `id`, `starLabel(n, max)`, `valueText(score, max)`. Event: `change`. With `name`, a hidden input sends the score with a form. A radiogroup when interactive, an image with a spoken score when read-only; the hover preview is for a mouse only.

## Carousel

`items`, `current` (bindable both ways: setting it scrolls the track), `label`, `loop`, `autoplay` (ms, 0 is off), `dots`, `slideClass`, `gap`, `previousLabel`, `nextLabel`, `pauseLabel`, `playLabel`, `slideLabel(n, m)`, `dotLabel(n)`, `roleDescription`, `slideRoleDescription`, default slot with `item` and `index`. Event: `change`. Scroll snap; the slide in view is announced; the end buttons stay focusable (`aria-disabled`). Autoplay pauses on hover and focus, has a visible pause button and never runs under reduced motion.

## VisuallyHidden

`as`, `focusable`, `href`. Text for a screen reader only; with `focusable` and `href` it is a skip link that appears on focus.

## LiveRegion

`message`, `politeness` (`polite | assertive`), `clearAfter` (ms), `key`, `visible`, exported `announce(text)`. Repeats the same words when `key` changes or `announce` is called.

## VirtualList

`items`, `itemHeight` (px), `height`, `overscan`, `label` (names the scroll region), `getKey`, default slot with `item` and `index`, exported `scrollToIndex(index, align)`. Event: `scroll` with the range of that scroll. Draws only the rows in view; rows carry `aria-setsize` and `aria-posinset`. Rows outside the window are not in the page, so a screen reader's browse mode and Tab reach only the drawn rows; for a list someone tabs through, prefer a short page of a plain `List`.

## AudioPlayer

`src` or `sources` (`{ src, type }[]`), `title` (or the default slot), `subtitle`, `label` (the region's name; `title` otherwise), `preload` (`metadata`), `loop`, `autoplay`, `rates` (`[0.75, 1, 1.25, 1.5, 2]`), `playLabel`, `pauseLabel`, `muteLabel`, `unmuteLabel`, `volumeLabel`, `seekLabel`, `speedLabel`, `errorLabel`, `timeText(current, total)`. Exported `play()`, `pause()`, `toggle()`. Events: `play`, `pause`, `ended`, `timeupdate`, `error`.

The kit's controls instead of the browser's: a large play button whose name follows the state, a seek bar (a real range input read as "1:23 of 4:56") with the buffered part behind it, the time, mute and volume (the volume slider is for a pointer; a phone uses its own buttons), and a speed menu. The player is a named region with its own tab stop; inside it Space or K, the arrows, J and L, M, Home, End and a digit work, and a control that owns a key (the seek bar's arrows, a button's Space) keeps it. A file that cannot play shows `errorLabel` as an alert.

## VideoPlayer

`src` or `sources`, `poster`, `tracks` (`{ src, kind?, srclang, label, default? }[]`, WebVTT), `label`, `preload`, `loop`, `muted`, `autoplay`, `aspect` (`'16 / 9'`), `rates` (`[0.5, 0.75, 1, 1.25, 1.5, 2]`), the labels of AudioPlayer plus `captionsLabel`, `fullscreenLabel`, `exitFullscreenLabel`, `pipLabel`, `loadingLabel`, `errorLabel`. Exported `play()`, `pause()`, `toggle()`. The element's events are passed on.

The picture sits on `--ui-media` (black in every theme) above a control bar in the theme: play, seek with buffering, time, volume, speed, captions (the element's own text tracks, drawn in the kit's face), picture in picture where the browser has it, and full screen (the video's own on iOS). The first play is a large button over the poster; a click on the picture plays and pauses, a double click goes full screen. In full screen the bar steps aside while the video plays and nothing moves, and never while paused or while focus is in it. The shortcuts are AudioPlayer's plus F (full screen) and C (captions). Waiting shows a named spinner; a failed source replaces the picture with `errorLabel` as an alert.

## InlineEdit

`value` (bindable), `placeholder`, `label`, `multiline`, `rows` (3), `required`, `requiredLabel` (`This cannot be empty`), `maxlength`, `validate(text)` (returns a message or nothing), `editing` (bindable), `startOn` (`click | dblclick | manual`), `selectOnEdit` (`true`), `selectBaseName` (selects the name before the last dot, for a file), `disabled`, `editLabel`, `saveLabel`, `cancelLabel`, `id`, `class`. Exported `edit()`. Events: `save` with `{ value, previous }` when the text really changed, `cancel`.

Text that turns into a field where it stands: a renamed note, a card title. At rest it is a button that reads as the text and adds `editLabel` for a screen reader; F2 or Enter opens the field, and so does a click or a double click by `startOn` (`manual` leaves it to `edit()` or `editing`). Enter saves (Ctrl or Cmd+Enter when `multiline`), Escape restores the old text without closing a dialog around it, and leaving the field saves unless the text is invalid, in which case the message is an alert and focus stays in the field. The save and cancel buttons beside the field keep focus on press, so a tap on Cancel is not first read as leaving and saving. Focus returns to the text after Enter, Escape or a button. In a table it goes in the `cell` slot (see `Table`).

## MentionTextarea

`value` (bindable), `label`, `hint`, `error`, `placeholder`, `rows` (4), `variant` (`underline | boxed`), `disabled`, `required`, `id`, `name`, `triggers` (`{ char, close?, kind }[]`, by default `[[`...`]]` for `link`, `#` for `tag`, `@` for `person`), `suggest(kind, query)` (an array or a promise of `{ value, label, description? }`), `limit` (8), `emptyLabel`, `loadingLabel`, `listLabel(kind)`, `countLabel(count)`, `class`. Events: `mention` with `{ kind, item }`, and the textarea's `focus` and `change`.

A textarea that completes `[[note links]]`, `#tags` and `@people`. When the caret follows a trigger, a list opens at the trigger with what `suggest` returns, filtered loosely by the query and marked; a promise keeps the last answer on screen until the new one lands. A one-character trigger needs a word boundary before it, so `C#` and `name@host` stay text. ArrowUp/Down move, Enter or Tab insert the token and a space, Escape closes the list for that token and leaves the text alone (a dialog around it stays open). The textarea stays a textbox: it names the list through `aria-controls` and the active row through `aria-activedescendant`, and a polite region says how many suggestions there are. The list opens above the line when there is no room below.

## Lightbox

`open` (bindable), `items` (`{ src, alt, caption?, width?, height?, kind?, poster? }[]`, where `kind: 'video'` — or `type: 'video'` — shows a player with controls instead of a picture), `index` (bindable), `loop`, `label` (`Pictures`), `closeLabel`, `previousLabel`, `nextLabel`, `zoomInLabel`, `zoomOutLabel`, `resetZoomLabel`, `thumbnailsLabel`, `counterText(n, total)`, `class`. Events: `change` with the new index, `close`. A video item is left alone by zoom and by the stage gestures, the arrow keys inside it drive the player, and its thumbnail is the `poster` or a muted player.

A full-screen viewer for pictures, and a modal dialog: Tab stays inside, the page stops scrolling, Escape closes only when it is the top overlay, and focus returns to what opened it. Left/Right move (they follow the reading direction), + and - zoom up to four times, 0 resets; a double click or double tap toggles zoom, a drag pans a zoomed picture, two fingers pinch, and a swipe sideways moves to the neighbour (mirrored in right-to-left text). The picture sits on `--ui-media`; the controls stay in the theme. A caption describes the dialog; with more than one picture a strip of thumbnails marks the current one with `aria-current`. The position and the `alt` are announced in a polite region, the neighbours are loaded ahead, and the current zoom is written to `data-zoom` on the stage.

## AttachmentCard

`name`, `size` (bytes), `meta` (a ready line shown instead of the formatted size, for a size the host only has as text), `type` (MIME), `href`, `preview` (an image URL), `progress` (0 to 100, `null` for none), `error`, `removable`, `locale`, `removeLabel`, `downloadLabel`, `uploadingLabel`, `class`. Events: `open` from the card body, `remove`.

One attached file. The body is a button; beside it sit a download link when there is an `href` (and no upload or error) and a remove button when `removable`. The name is shortened in the middle so its extension stays in view (`very-long-na….pdf`, `backup.tar.gz` kept whole), and the full name is the `title` and the accessible name. The size is formatted for `locale` in steps of 1024. `progress` draws an upload, `error` replaces the size with a message and marks the edge, and `preview` shows a thumbnail for an image, falling back to the kind's icon if it fails. The kind (`image | video | audio | pdf | archive | text | other`, from the MIME type, then the name) is written to `data-kind`. The component's module also exports `splitName`, `fileKind` and `formatFileSize`, but `src/index.js` does not re-export them.

## SortableList

`items` (bindable), `getKey` (`item.id`, or the item), `label`, `orientation` (`vertical | horizontal`), `handle` (`true`), `disabled`, `grabLabel`, `itemLabel(item)` (`label`, `title` or the item as text), `announceGrab`, `announceMove`, `announceDrop`, `announceCancel` (each `(item, position, total)`; cancel takes `(item, position)`), `class`. Slot `item` with `item`, `index` and `dragging`. Event: `change` with `{ items, from, to }` when the order really moved.

A list a person puts in their own order. `items` changes only when a drag is dropped. With `handle`, a grip button at the start of each row is the only thing that drags, so the row's content stays clickable and a swipe still scrolls on a phone; without it the whole row is the button and a finger rests on it briefly before it lifts. The drag runs on pointer events, not the HTML5 drag API, so it works under a finger and scrolls its container near an edge. Keyboard: the grips are one roving tab stop; Up/Down (Left/Right when horizontal, following the reading direction) walk between them; Space or Enter picks a row up, the arrows move it, Home/End send it to an end, Space or Enter drops it and Escape puts it back. Every step is spoken through a polite live region in the words of the `announce*` props.

## KanbanBoard

`columns` (bindable, `{ id, title, items }[]`), `getKey`, `label`, `disabled`, `grabLabel`, `emptyLabel` (`No cards`), `itemLabel(item)`, `announceGrab`, `announceMove`, `announceDrop`, `announceCancel` (as on `SortableList`, with the column's title as the last argument), `class`. Slots `card` (`item`, `column`, `dragging`) and `column-header` (`column`, `count`). Event: `change` with `{ columns, item, from: { column, index }, to: { column, index } }`, column ids, when a card really moved.

Columns of cards that move within a column and between columns. The whole card is the handle: a mouse drags after a few pixels, a finger rests on the card briefly first. Keyboard: the board is one roving tab stop; the arrows walk between cards; Space or Enter picks a card up, Up/Down move it within its column, Left/Right carry it to the neighbouring column (following the reading direction), Space or Enter drops it and Escape puts it back, each step announced. On a narrow screen the columns scroll sideways and snap; from `md` they share the width. A card is a button, so what the `card` slot draws should not hold controls of its own. The kit owns the drag and the keyboard model; what a column means and where the change is saved belong to the host.

## Menubar

`menus` (`{ label, items, disabled? }[]`, where `items` are the rows `ContextMenu` takes), `label` (`Application menu`), `menuLabel` (`Menu`, the folded button on a phone), `keyLabels`, `focusKey` (`'f10'`; `'alt'` for a lone Alt press, `''` to leave the keys to the host), `class`. Event: `select` with the item.

An application menu bar: File, Edit, View. The bar is one tab stop; Left/Right walk its menus (following the reading direction), Home/End reach the ends, a typed letter jumps to a menu, and Down, Enter or Space open one. Once a menu is open, the arrows and the pointer carry the open state to the neighbouring menu, as a desktop bar does. Submenus open to the end side, which is the left in right-to-left text. `shortcut` on an item only draws the keys; running them is the host's, for instance through `createShortcuts`. Below 640px the bar folds into one `menuLabel` button that lists every menu under headings.

## ShortcutsDialog

`open` (bindable), `shortcuts` (`{ keys, label, group }[]` or a registry from `createShortcuts`), `title` (`Keyboard shortcuts`), `searchLabel`, `emptyLabel`, `otherLabel` (`General`, the group of an entry without one), `orLabel` (`or`), `closeLabel`, `hotkey` (`'?'`; `''` when the registry carries the key), `keyLabels`, `class`. Event: `close`.

The keyboard help: every shortcut in groups, with the platform's key caps and a loose search over the labels. `keys` is one shortcut (`mod+shift+z`) or an array of alternatives, joined by `orLabel`. It is a `Modal` with focus on the search field; the first Escape clears a typed search, the next one closes. `hotkey` toggles it from anywhere on the page except inside a text field. Key sequences stay left to right in every language.

## Shortcuts registry

`createShortcuts()` and the `shortcuts` action, both exported from `@monos/ui`, keep one list of keyboard shortcuts for an app. The host declares each shortcut once; the same list runs the keys, draws `ShortcutsDialog` and warns when two features claim one key.

```js
import { createShortcuts, shortcuts } from '@monos/ui';

const registry = createShortcuts();
const off = registry.register({ id: 'new', keys: 'mod+n', label: 'New note', group: 'File', run: newNote });
```

```svelte
<!-- keys pressed inside the node -->
<div use:shortcuts={registry}>...</div>

<!-- keys pressed anywhere on the page -->
<div use:shortcuts={{ registry, global: true }}>...</div>
```

`register({ id, keys, label, group, scope, when, run, allowInFields })` returns a function that removes the entry; `unregister(id)` does the same. `list` is a readable store of the entries, which is what `ShortcutsDialog` reads. `handle(event)` runs the first entry that matches and returns `true` when one ran. `keys` is one shortcut or an array, written as `mod+shift+z`; `mod` is Cmd on a Mac and Ctrl elsewhere, and a punctuation key such as `?` ignores Shift unless Shift is written, because the character, not the key under it, is the shortcut. No entry fires while focus is in a text field unless it sets `allowInFields`; a key a control already handled (`defaultPrevented`) or a key pressed while composing text is left alone; `when(event)` can refuse. Outside a production build, two entries in the same `scope` with the same keys print a warning, and the first registered runs. `scope` only decides which entries are compared; `handle` does not filter by it, so shortcuts in different scopes that share keys rely on the host to have only one of them registered or listening at a time. The action listens on its node, so keys only fire while focus is inside it, or on the window with `global: true`.

## RangeSlider

`value` (`[low, high]`, bindable), `min` / `max` / `step` (`0` / `100` / `1`), `minDistance` (`0`), `label`, `minLabel` (`Minimum`), `maxLabel` (`Maximum`), `hint`, `format(number)`, `name`, `disabled`, `id`, `class`. Events: `input` and `change` with the pair.

The WAI-ARIA multi-thumb slider: two real range inputs over one track, each named and read with `format`, so the browser's keys work and a touch screen reader adjusts each thumb on its own. The thumbs never cross, and `minDistance` keeps them apart. With `name`, the two values are sent with a form as `<name>-min` and `<name>-max`.

## Meter

`value`, `min` (`0`), `max` (`100`), `low`, `high`, `optimum`, `label`, `valueText(value, max)` (`7 of 10`), `showValue` (`true`), `size` (`sm | md | lg`), `class`.

How full something is: storage used, a quota, words against a limit. It is `role="meter"`, not a progress bar, because the value is a level rather than a task moving to its end. Without bands the fill is ink; with `low`, `high` or `optimum` it follows the native `<meter>` rule: the optimum's band is success, a band next to it warning, the band across from it danger. `valueText` is what a screen reader hears and, unless `showValue` is off, what is shown.

## RelativeTime

`date` (a `Date`, string or number), `locale`, `numeric` (`auto | always`), `style` (`long | short | narrow`), `live` (`true`), `titleFormat` (`Intl.DateTimeFormat` options, full date and short time), `class`.

A moment said relative to now ("2 minutes ago", "yesterday") in a `<time>` element whose `datetime` and `title` carry the exact moment. With `live` it refreshes itself: every ten seconds in the first minute, then at the moment the rounded text would change (never later than a day). An invalid date renders nothing. `formatRelative(date, now, locale, options)` is exported from `@monos/ui` for text outside the component.

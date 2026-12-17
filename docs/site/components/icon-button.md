# IconButton

Source: Paper file "Charming glow", page "Inputs & Actions", row "IconButton" (boards `_Introduction · IconButton`, `IconButton`, `_Agent Spec · IconButton`). Component: Paper `Cb3` (icon: `Cb1`, tooltip: `Cb1H`). Doc chrome: "Weft DSL / Documentation" top bar, "Blade AI" product label. App classes: `.icon-btn` (ghost) and `.round-btn` (round) in `app/globals.css`.

## Props & Tokens

The options an IconButton offers, and the styles it is built from.

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Variant (`variant`) | Flat or bordered look. | Choice | Ghost (`ghost`), Round (`round`) | Ghost (`'ghost'`) |
| State (`state`) | Which interaction state is shown. | Choice | Default (`default`), Hover (`highlighted`), Focus (`focus`), Pressed (`pressed`) | Default (`'default'`) |
| Disabled (`disabled`) | Fades the control to 50%. Overrides State. | Toggle | On (`true`), Off (`false`) | Off (`false`) |
| Selected (`selected`) | Toggled on, such as Show details or an active Filter. Stays filled; Round also sits pushed in. Composes with State. Overridden by Disabled. | Toggle | On (`true`), Off (`false`) | Off (`false`) |
| Icon (`icon`) | The glyph. | Icon | — | More icon (`<Icon name="more" size={16} color="var(--interactive-icon-gray-normal)" />`) |

App-code only (not Paper props): `aria-label` (required, same words as the tooltip), `aria-pressed` (set to the same value as `selected`), `aria-expanded` (menu triggers), `data-tip` and `data-kbd` (tooltip text and shortcut).

Notes from the component code: effective state is `disabled ? 'disabled' : state`. Size is fixed: 28 × 28, `flex-shrink: 0`. Selected applies when `selected && !disabled`: Ghost fills with Faded (Faded / Highlighted on hover); Round fills with Faded, takes the Highlighted border and an inset Mid raised shadow (Faded / Highlighted on hover). The icon colour stays Interactive / Icon / Gray / Normal because the icon is a slot. The app's `.round-btn.on` / `.round-btn.details.on` uses a filled background (#f0f0f1) and #d5d5d6 border.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Ghost shape | Radius / Control → `--radius-control` | 6 px. No border. |
| Round shape | Radius / Pill → `--radius-pill` | 1 px border. |
| Ghost fill | Interactive / Background / Gray / Faded · Faded / Highlighted → `--interactive-background-gray-faded`, `--interactive-background-gray-faded-highlighted` | Transparent at rest and when disabled. Faded on hover and focus, Faded / Highlighted when pressed. |
| Round fill | Interactive / Background / Gray / Default · Highlighted · Faded · Disabled → `--interactive-background-gray-default`, `--interactive-background-gray-highlighted`, `--interactive-background-gray-faded`, `--interactive-background-gray-disabled` | Highlighted on hover and focus, Faded when pressed. |
| Round border | Interactive / Border / Gray / Default · Highlighted → `--interactive-border-gray-default`, `--interactive-border-gray-highlighted` | Highlighted on hover and pressed. |
| Icon | Interactive / Icon / Gray / Normal → `--interactive-icon-gray-normal` | Size 16 (14 to 16 allowed). |
| Elevation (round) | Elevation / Low · Mid raised → `--elevation-low`, `--elevation-mid-raised` | Rest `0 1px 1px`, hover `0 1px 2px`, pressed `inset 0 1px 2px`. Same as the secondary Button. Ghost has no shadow. |
| Focus ring | Focus ring / Neutral → `--focus-ring-neutral` | `0 0 0 3px`, no gap. |
| Selected | Interactive / Background / Gray / Faded · Faded / Highlighted → `--interactive-background-gray-faded`, `--interactive-background-gray-faded-highlighted`; Round also `--interactive-border-gray-highlighted` and `inset 0 1px 2px var(--elevation-mid-raised)` | Ghost and Round. Faded / Highlighted on hover. Disabled overrides it. |
| Disabled | Opacity 0.5 on the whole control | Round also uses the Disabled fill and drops its shadow. |

## Variations

### Variant

Ghost for toolbars, the top bar and panel headers. Round for a bordered control beside other bordered controls.

Preview: five symbols (filter, search, more, close, sidebar) in each variant.

| Variant | Code | Typical use |
|---|---|---|
| Ghost | `variant="ghost"` | Sidebar toggle, star, more actions, close, previous and next |
| Round | `variant="round"` | Search, Filter, Show details in a table toolbar |

### Size

One size, 28 × 28, the same height as a Small Button.

### Patterns

| Pattern | What the preview shows |
|---|---|
| Top bar | Three Ghost buttons: sidebar, star, more. |
| Table toolbar | Round search, filter (hover) and details, with the Filter tooltip below. |
| Previous / next record | Up chevron (`chevU`, disabled) and down chevron (`chevD`) on the first record, as in the app. |
| Selected toggle | Round Show details button in its selected state in the table toolbar. |
| Close | One Ghost close button. |

## Usage guidelines

### Icon alone or with a label

**Do** Use an icon alone for a universally known symbol that repeats, such as search, filter, close or more.
**Don't** Use an icon alone for a consequential or unfamiliar action such as Post or Export. Use a Button with a label.

### Name every button

**Do** Add an `aria-label` and a tooltip with the same words, for example "Next page".
**Don't** Ship an icon button with no accessible name, or a tooltip that says something different.

### Keep the target

**Do** Keep 28 × 28 even when the glyph is 14 px.
**Don't** Shrink the target to match a small glyph.

### Choose the variant

**Do** Use Ghost in toolbars and Round next to other bordered controls.
**Don't** Mix Ghost and Round in the same row.

### Toggles

**Do** Set `selected` and `aria-pressed` together so the button shows a filled background while on.
**Don't** Use colour alone to show a toggle is on.

## Content guidelines

How to write tooltips and accessible names.

- Name the action, not the picture: "Filter", not "Funnel icon". Use a verb for actions: "Close orders", "Hide Ronin".
- A toggle names what a press will do: "Show details" when off, "Hide details" when on.
- Add the shortcut after the name in the tooltip when there is one: "Filter  F".
- Sentence case, no full stop.

## Platforms

### Desktop

Tooltips open on hover and keyboard focus. Place Ghost buttons 4 px apart, Round buttons 8 px apart.

### Tablet

Same as desktop. Keep 28 × 28; if the toolbar gets tight, move actions into a "More actions" menu.

### Mobile

Touch has no hover, so the tooltip is not seen. Use a larger target (at least 44 × 44, add padding without changing the glyph) and a visible label for anything not universally known. Put secondary actions in a menu.

## Accessibility

### Meaning

Announced as a button, named by `aria-label`. The glyph is `aria-hidden`. Without a visible label the name and the tooltip are the only label, so they use the same words.

### States

Disabled is announced as unavailable and skipped by Tab. Toggles (`selected`) announce pressed or not pressed through `aria-pressed`. Menu triggers announce expanded or collapsed.

### Keyboard

| Key | What happens |
|---|---|
| Tab | Moves focus to the button and opens its tooltip. Shift and Tab moves back. |
| Enter or Space | Presses the focused button. |
| Esc | Closes the tooltip without moving focus. |

### Colour contrast

Measured on the real styles, against the WCAG 2.2 targets: 4.5:1 for text, 3:1 for icons and borders that carry meaning.

| Part | Styles | Ratio | Target | Result |
|---|---|---|---|---|
| Icon at rest | Interactive / Icon / Gray / Normal on Surface / Background / Gray / Intense (`--interactive-icon-gray-normal` on `--surface-background-gray-intense`) | 7.72:1 | 3:1 | Pass |
| Icon on hover (Ghost) | Same icon on Interactive / Background / Gray / Faded (`--interactive-background-gray-faded`) | 7.02:1 | 3:1 | Pass |
| Icon on hover (Round) | Same icon on Interactive / Background / Gray / Highlighted (`--interactive-background-gray-highlighted`) | 7.40:1 | 3:1 | Pass |
| Icon when selected | Same icon on Faded (`--interactive-background-gray-faded`), Faded / Highlighted on hover | 7.02:1 (6.08:1 on hover) | 3:1 | Pass |
| Icon when pressed (Ghost) | Same icon on Interactive / Background / Gray / Faded / Highlighted (`--interactive-background-gray-faded-highlighted`) | 6.08:1 | 3:1 | Pass |
| Round border | Interactive / Border / Gray / Default on Surface / Background / Gray / Intense (`--interactive-border-gray-default` on `--surface-background-gray-intense`) | 1.27:1 | 3:1 | Fails. The icon carries the meaning and the button has a hover state |
| Round border on hover | Interactive / Border / Gray / Highlighted (`--interactive-border-gray-highlighted`) | 1.48:1 | 3:1 | Fails, same reason |
| Focus ring | Focus ring / Neutral on Surface / Background / Gray / Intense (`--focus-ring-neutral` on `--surface-background-gray-intense`) | 3.42:1 (3.28:1 on zinc-50, 3.11:1 on zinc-100) | 3:1 | Pass |
| Disabled icon | Icon colour at 50% opacity on white | 2.37:1 | exempt | Disabled controls are exempt |

Target size: 28 × 28 meets WCAG 2.2 Target Size (Minimum), 24 × 24.

## Design reasoning

Context is finance operations: reconciling payouts, posting journals and exporting reports. Icon buttons carry the repeated, low-risk actions around a table (filter, search, page, close), so they must be fast to hit and quiet to look at. Consequential actions get a labelled Button.

### Per variant

| Variant | Reasoning |
| --- | --- |
| Ghost | The default in toolbars and the top bar. Several icon actions in a row would turn into a line of boxes if each had a border, so they stay flat and the hover fill marks them as live (NN/g signifiers). |
| Round | For a control that sits beside other bordered controls, such as Filter next to a Search field. The hairline border and Low shadow match the secondary Button, so icon and text controls read as one family. The pill shape sets it apart from square-cornered cells. |

### Per part

| Part | Reasoning |
| --- | --- |
| Container | 28 × 28 around a 16 px glyph. A bigger target is faster to hit (Fitts's law), and 28 matches a Small Button so toolbar rows keep one rhythm. |
| Icon | One recognisable symbol in the gray icon colour. Alone it only works for universally known shapes (filter, search, close, more). |
| Border and lift | Round only. A hairline border and a Low shadow signal that it can be pressed. Ghost stays flat. |
| Tooltip and name | Opens on hover and focus with the name and shortcut. The same text is the accessible name, so pointer, keyboard and screen reader users get one label. |

### Per state

| State | Reasoning |
| --- | --- |
| Default | Ghost is flat on purpose so a toolbar stays calm. Round rests on a slight lift. The icon is 7.7:1 against white, so the symbol is clear before any hover. |
| Hover | For Ghost the fill is the only signifier, so it appears the moment the pointer arrives. The tooltip then answers what the symbol does. |
| Focus | A solid 3 px grey ring at 3:1 shows keyboard users where they are; the same ring is used on every control. Keep at least 4 px around the target so rings do not touch. |
| Pressed | Round turns its shadow inset so it looks pushed in; Ghost darkens one step. Both confirm within about 100 ms that the press registered. |
| Selected | A toggle has to show that it is on without being touched, so the control stays filled and Round stays pushed in. The on state is visible at a glance and mirrors `aria-pressed`. |
| Disabled | Used for Previous and Next at the ends of a list. The button stays in place and fades, so neighbours do not shift, and Tab skips it. |

### When to use a Button instead

Use an icon alone when the symbol is universally known, the action repeats, and space is tight. When the action is unfamiliar or consequential, such as posting a journal or exporting a report, use a Button with a label. A guess at a symbol should never be what starts a financial action.

### Feedback

Hover, focus and pressed each answer within about 100 ms, so the user is never unsure the click registered. With no label to change, the visual state change and the tooltip are the feedback.

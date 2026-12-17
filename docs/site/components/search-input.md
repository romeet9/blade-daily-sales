# SearchInput

Source: Paper file "Charming glow", page "Inputs & Actions", row "SearchInput" (boards `_Introduction · SearchInput`, `SearchInput`, `_Agent Spec · SearchInput`). Component: Paper `Cb4` (renamed from SearchField). Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Inputs · SearchInput". Names follow Razorpay Blade (SearchInput, BaseInput).

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Placeholder (`placeholder`) | Hint shown while empty. Says what can be searched. | Text | — | `'Search order, payout, amount'` |
| Value (`value`) | The query. A non-empty value shows the clear button and hides the key hint. | Text | — | `''` |
| Key hint (`shortcut`) | App-specific key hint shown while empty. Not in Blade. | Text | — | `'⌘K'` |
| Size (`size`) | Field height: 34 px or 40 px. | Choice | Medium (`medium`), Large (`large`) | Medium |
| State (`state`) | Shows pointer or keyboard state on the canvas. In code it comes from `:hover` and `:focus-within`. | Choice | Default (`default`), Highlighted (`highlighted`), Focus (`focus`) | Default |
| Validation (`validationState`) | Error or success styling. | Choice | None (`none`), Error (`error`), Success (`success`) | None |
| Error text (`errorText`) | Message under the field when validation is Error. | Text | — | empty |
| Success text (`successText`) | Message under the field when validation is Success. | Text | — | empty |
| Disabled (`isDisabled`) | Flat grey field, no clear button, no key hint. | Switch | — | Off |
| Loading (`isLoading`) | Loader replaces the clear button. | Switch | — | Off |
| Search icon (`showSearchIcon`) | Leading magnifier. | Switch | — | On |

There is no `clearable` prop: Blade shows the clear button whenever there is a value, so this component does too (not when disabled or loading). Behaviour props (`label`, `accessibilityLabel`, `onChange`, `onSubmit`, `onClearButtonClick`) are app code and have no Paper control.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Fill | Surface / Background / Gray / Intense → `--surface-background-gray-intense` | White. |
| Border | Interactive / Border / Gray / Default → `--interactive-border-gray-default`; radius Input → `--radius-input` | 1 px. Decorative. |
| Resting shadow | Elevation / Low → `inset 0 1px 1px var(--elevation-low)` | A faint recess at the top edge. |
| Highlighted border | Interactive / Border / Gray / Highlighted → `--interactive-border-gray-highlighted` | Hover. Also the border on focus. |
| Focus ring | Focus ring / Neutral → `0 0 0 3px var(--focus-ring-neutral)` | 3 px, no gap, after the inset shadow. |
| Query | Surface / Text / Gray / Normal → `--surface-text-gray-normal` | 13 px (14 px large). |
| Placeholder, icon, key hint | Surface / Text / Gray / Muted → `--surface-text-gray-muted` | Key hint is Geist Mono 11 px. |
| Clear icon | Interactive / Icon / Gray / Normal → `--interactive-icon-gray-normal` | 14 px in a 20 px box, radius `--radius-keycap`. |
| Error | Feedback / Border / Negative / Intense → `--feedback-border-negative-intense` | Border. |
| Error message | Feedback / Text / Negative / Intense → `--feedback-text-negative-intense` | 12 px help text. |
| Success | Feedback / Border / Positive / Intense → `--feedback-border-positive-intense`; check `--feedback-icon-positive-intense` | The success message uses Feedback / Text / Positive / Intense → `--feedback-text-positive-intense`. |
| Disabled | `--interactive-background-gray-disabled`, `--interactive-border-gray-disabled`, `--interactive-text-gray-disabled`, `--interactive-icon-gray-disabled` | No shadow. |

Help text: 12 px / 16 px Inter, 4 px below the field, shown only for Error (`errorText`) or Success (`successText`). Empty by default, so the field height does not change.

Sizes: medium 34 px high, large 40 px, 260 px wide by default (layout sets the width), padding 0 10 px, gap 8 px.

## Variations

Preview: medium and large, each empty (with key hint) and with a query (with clear button).

| Size | Code | Use |
|---|---|---|
| Medium | `size="medium"` (default) | Toolbars and panels, level with the 34 px buttons. |
| Large | `size="large"` | A search that is the page's main task. |

Not covered yet: a small 32 px size (the orders drawer search is 32 px in the app today), a pill shape (the settings sidebar search), and help text for the Warning or Info kinds.

## Usage guidelines

### Search before filter

**Do** Place the field at the start of the toolbar, above what it searches, and pair it with Chips for status, date and method.
**Don't** Add two search fields for the same content.

### Say what can be searched

**Do** Name the searchable things in the placeholder: "Search order, payout, amount".
**Don't** Use the placeholder as the only label, or "Search..." alone.

### Always answer

**Do** Show rows, a loader or an empty state with a way out after every search.
**Don't** Leave a blank area.

## Content guidelines

Placeholders are a short verb and the things searched. Keep the query as typed; do not reformat it. Messages are one short sentence in sentence case with a full stop: error says what failed and names the query (“No orders match ‘ORD-98’.”), success says how much was found (“3 orders found.”). No “Error:” prefix and no blame. The key hint is one key combination.

## Platforms

### Desktop
260 px field in the top bar. The key hint is shown.

### Tablet
Same. The top-bar field hides below a 1000 px pane width in the app.

### Mobile
Full container width. Hide the key hint on touch.

## Accessibility

### Meaning
Wrap in `role="search"`. The input is `type="search"` with `autocomplete="off"` and an accessible name (`aria-label` when there is no visible label). The clear button is `type="button"` with `aria-label="Clear search"`. The key hint is `aria-hidden`. Give the message element an `id` and point the input at it with `aria-describedby`. With error also set `aria-invalid="true"`. Announce a success message politely (`role="status"`). Hide the browser's own clear button (`::-webkit-search-cancel-button`).

### Keyboard

| Key | What happens |
|---|---|
| Key hint key (⌘K) | Focuses the input from anywhere outside a text field. |
| Tab | Field, then the clear button when shown. |
| Enter | Submits the search. |
| Esc | Clears the query first, then blurs the field. |
| Enter / Space on clear | Clears and returns focus to the input. |

### Colour contrast

Measured on the real styles, against WCAG 2.2: 4.5:1 for text, 3:1 for focus indicators. The border is decorative.

| Part | Styles | Ratio | Target | Result |
|---|---|---|---|---|
| Query | `--surface-text-gray-normal` on `--surface-background-gray-intense` | 17.72:1 | 4.5:1 | Pass |
| Placeholder, key hint | `--surface-text-gray-muted` on `--surface-background-gray-intense` | 5.4:1 | 4.5:1 | Pass |
| Clear icon | `--interactive-icon-gray-normal` on `--surface-background-gray-intense` | about 7.9:1 | 3:1 | Pass |
| Focus ring | `--focus-ring-neutral` on `--surface-background-gray-intense` | 3.42:1 | 3:1 | Pass |
| Border | `--interactive-border-gray-default` on white | about 1.27:1 | 3:1 | Decorative. The field is identified by its shape, magnifier and placeholder, not by the border (WCAG 1.4.11 does not apply to a non-essential outline) |
| Error message | `--feedback-text-negative-intense` on white / zinc-50 / zinc-100 | 6.42:1 / 6.15:1 / 5.84:1 | 4.5:1 | Pass (12 px text) |
| Success message | `--feedback-text-positive-intense` (green-800) on white | 7.13:1 | 4.5:1 | Pass (12 px text) |
| Disabled text | `--interactive-text-gray-disabled` | below 4.5:1 | — | Exempt (disabled controls) |

## Design reasoning

Why the field looks and behaves the way it does. The context is finance operations: finding an order, payout or amount in a long list.

### Choosing it

| Situation | Reasoning |
|---|---|
| Find a row on this page | Search narrows a list already on screen, so it takes the medium size and sits level with the 34 px buttons beside it. Large is for a search that is the page's main task (Fitts's law). |
| Narrow by status or date | That is filtering: use Chips next to the field. |

### Per part

| Part | Reasoning |
|---|---|
| Container | White, hairline border, faint inset shadow. The inset reads as a recess, which signals "type here" without a heavy outline. |
| Search icon | Leads, because people scan left to right and look for it first. |
| Query | Truncates with an ellipsis instead of wrapping, so the field keeps its height. |
| Clear button | Shown whenever there is a query. One click empties the field and keeps focus in it, cheaper than selecting and deleting (Fitts's law). |
| Key hint | Teaches the shortcut while empty, then makes way for the clear button so the two never compete. |

### Per state

| State | Reasoning |
|---|---|
| Default | Quiet field. The border is decorative. |
| Highlighted | Only the border darkens, so hover never competes with focus. |
| Focus | The standard 3 px ring plus a darker border. |
| Loading | A quiet loader in the clear slot says results are coming without moving the layout. |
| Error / Success | Colour plus help text (error) or a check (success), so colour is not the only signal. |
| Disabled | Flat grey, faded text. Used only where the field's absence would confuse. |

### Feedback

The list is the real feedback: every search shows rows, a loader or an empty state. Focus is the one loud state on the field itself.

## Gaps

- No small (32 px) size, though the orders drawer search is 32 px.
- No pill variant (settings sidebar search) and no count text ("3 of 12").
- The app's `.search` has no focus ring, no clear button and no loading state yet. The spec here is ahead of the code.
- App shadow `--shadow-control` is the old double outer shadow; the new spec is `inset 0 1px 1px var(--elevation-low)`.

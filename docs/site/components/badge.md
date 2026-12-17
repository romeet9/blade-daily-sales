# Badge

Source: Paper file "Charming glow", page "Display & Navigation", row "Badge" (boards `_Introduction · Badge`, `Badge`, `_Agent Spec · Badge`). Component: Paper `Cb6`. Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Feedback · Badge".

**What it is.** A status label, the `chip` pill of the daily sales list (`.chip` in `app/globals.css`, used in `app/DailySales.tsx`). The name follows Razorpay Blade (**Badge**). The interactive filter chip (`.fchip`, the "Payout processor is Amazon" pill with operator, value and remove) and the view tab (`.vtab`) are separate controls and are not Paper components yet.

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Status (`status`) | Picks the intent and colour. | Choice | Not built (`not-built`, Notice), Draft (`draft`, Neutral), Posted (`posted`, Positive), Reconciled (`reconciled`, Positive) | Draft (`'draft'`) |
| Label (`label`) | The visible text. | Text | — | `'Journal draft'` |

Notes from the component code: there is no size, state, disabled, selected or icon prop. The app adds the record reference as a link inside the badge (`Posted · JE-1042`); in Paper it is plain text in `label`.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Container | Radius / Pill → `--radius-pill`; Border → `--surface-border-gray-normal` | 1 px hairline, padding `2px 8px`, 22 px tall, `align-self: flex-start`. |
| Notice fill and label | Feedback / Background / Notice / Subtle → `--feedback-background-notice-subtle`; Feedback / Text / Notice / Intense → `--feedback-text-notice-intense` | Not built. |
| Neutral fill and label | Feedback / Background / Neutral / Subtle → `--feedback-background-neutral-subtle`; Feedback / Text / Neutral / Intense → `--feedback-text-neutral-intense` | Draft. |
| Positive fill and label | Feedback / Background / Positive / Subtle → `--feedback-background-positive-subtle`; Feedback / Text / Positive / Intense → `--feedback-text-positive-intense` | Posted, Reconciled. |
| Label type | Inter 11 px / 16 px, weight 400 | `font-family: var(--font-sans)`. |
| Elevation | None | Flat on purpose: nothing here can be pressed. |

Raw values left in the component: none. The app CSS still uses hex (`#f4f4f5`, `#fffbeb`, `#f0fdf4`) that the Paper tokens already match.

## Variations

Preview: the four statuses with label only, and with a reference after the label.

| Status | Intent | Code | Label examples |
|---|---|---|---|
| Not built | Notice (amber) | `status="not-built"` | Not built · Not built · 2 lines |
| Draft | Neutral (grey) | `status="draft"` | Draft · Draft · JE-1040 |
| Posted | Positive (green) | `status="posted"` | Posted · Posted · JE-1042 |
| Reconciled | Positive (green) | `status="reconciled"` | Reconciled · Reconciled · JE-1042 |

## States

A badge is a static label: no hover, focus, pressed, selected, disabled or loading state. Each status is one fixed look.

| State | Behaviour |
|---|---|
| Default | The only state. Flat, no shadow. |
| Hover | No change. |
| Focus | Not focusable, not in the tab order. |

## Usage guidelines

### Status, not action

**Do** Use it to show where a record stands.
**Don't** Use it as a button, filter or tab. A control that toggles a filter is a filter chip (`aria-pressed`), a control that switches a view is a SegmentedControl, and moving between pages is Tabs.

### Colour with meaning

**Do** Keep one colour for one meaning across the app: green done, amber needs the user, grey in progress.
**Don't** Use colour alone, or use green for something that is not finished.

### Reference after the label

**Do** Put the record reference after a dot: `Posted · JE-1042`.
**Don't** Add a shadow or a hover change.

## Content guidelines

One to three words. A short noun or adjective that names the status (Draft, Posted, Reconciled). The reference follows after a dot and is not part of the status word.

## Platforms

Web only. The badge hugs its text and never wraps.

## Accessibility

- Plain text with a status meaning; no `role` needed in a static list. Use `role="status"` on a wrapper only when the status changes on screen without a reload.
- Not focusable and no `aria-pressed`. `aria-pressed` belongs to a filter chip that toggles.
- Colour is never the only cue: each status has its own word (WCAG 1.4.1).

### Colour contrast

Measured on the real styles against the WCAG 2.2 targets: 4.5:1 for text, 3:1 for borders and meaningful fills. The text sits on its own fill, so the surface behind the badge (white, zinc-50 or zinc-100) does not change the text ratio.

| Part | Styles | Ratio | Target | Result |
|---|---|---|---|---|
| Notice label on fill | `--feedback-text-notice-intense` on `--feedback-background-notice-subtle` | 6.84:1 | 4.5:1 | Pass |
| Neutral label on fill | `--feedback-text-neutral-intense` on `--feedback-background-neutral-subtle` | 9.50:1 | 4.5:1 | Pass |
| Positive label on fill | `--feedback-text-positive-intense` (green-800) on `--feedback-background-positive-subtle` (green-50) | 6.81:1 | 4.5:1 | Pass |
| Notice / Neutral / Positive fill vs white | fill vs `--surface-background-gray-intense` | 1.04 / 1.10 / 1.05 | 3:1 | Decorative. The word carries the status (WCAG 1.4.1, 1.4.11 does not apply to a label whose text identifies it) |
| Fills vs zinc-50 | fill vs `--neutral-zinc-50` | 1.01 / 1.05 / 1.00 | 3:1 | Decorative, same reason |
| Fills vs zinc-100 | fill vs `--neutral-zinc-100` | 1.06 / 1.00 / 1.05 | 3:1 | Decorative. The Neutral fill disappears on a zinc-100 surface; the hairline and the text keep the badge readable |
| Hairline border vs white / zinc-50 / zinc-100 | `--surface-border-gray-normal` | 1.27 / 1.22 / 1.15 | 3:1 | Decorative. Shape is a nicety, not the only cue |

No fix was needed; every text pair passes with existing tokens.

## Design reasoning

Why the badge looks and behaves the way it does. The context is finance operations: scanning a list of sales days for the ones that still need a journal.

### Choosing it

| Situation | Reasoning |
|---|---|
| Status of a record | A badge is a label. A control that narrows a list is a filter chip, a control that switches a view is a SegmentedControl, moving between pages is Tabs. A pressable pill lifts; a pill that is only a label never does (NN/g signifiers). |

### Per part

| Part | Reasoning |
|---|---|
| Container | Full pill, 22 px, hairline border. It separates a label from the square-cornered cells and the pressable controls, and the hairline keeps a pale fill visible on white. |
| Fill | Subtle tint of the intent so the status is spotted while scanning. The word beneath carries the meaning. |
| Label | 11 px Inter in the intense text colour of the intent. Small enough that the badge supports the row. |

### Per state

| State | Reasoning |
|---|---|
| Default | No shadow: a lift would promise a click that does nothing. |
| Hover | No change, so the badge does not signal an action it does not have. |
| Focus | None: a label is not a control, and a tab stop with nothing to do is noise. |

### Feedback

Colour plus text, never colour alone (about one in twelve men cannot tell amber from green reliably). One colour keeps one meaning across the app: green done, amber needs the user, grey in progress. Red is not used, because an unposted day is work, not an error.

## Gaps

- A real Chip (filter chip with operator, value, remove, selected pressed-in state and `aria-pressed`) and the `vtab` view tab are not built.
- The reference link inside the label (`JE-1042`) is plain text in the component.
- No `size` or icon prop; Blade Badge has sizes, `variant` and `icon`.
- The approved elevation for filter chips (unselected `0 1px 1px var(--elevation-low)`, hover `0 1px 2px var(--elevation-mid-raised)`, selected `inset 0 1px 2px var(--elevation-mid-raised)`) applies to the filter chip, which does not exist in Paper yet. `.fchip` in the app still uses hex and a hard border.

# Indicator

Source: Paper file "Charming glow", page "Display & Navigation", row "Indicator" (boards `_Introduction · Indicator`, `Indicator`, `_Agent Spec · Indicator`). Component: Paper `CbE` (renamed from Status). Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Feedback · Indicator".

**What it is.** An icon and a word that report where a record stands, the `.po-st` span of the app (`StatusCell` in `app/Posting.tsx`, `MatchCell` in `app/SalesMatch.tsx`, the all payouts and payout detail cells). The name follows Razorpay Blade (**Indicator**). Blade's Indicator is a dot with `color`, `emphasis`, `size` and `accessibilityLabel`; this one adds an icon and a visible label because the app needs both. A pill with a tint is a Badge, and a control that toggles a filter is a filter chip.

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Color (`color`) | Picks the intent: icon and label colour. Blade prop name and values. | Choice | Positive (`positive`), Notice (`notice`), Neutral (`neutral`), Information (`information`) | Positive (`'positive'`) |
| Icon (`icon`) | Picks the icon shape. **Invented for this app**, Blade has no icon on Indicator. | Choice | Check (`check`), Warning (`warning`), Clock (`clock`), Half circle (`half`), Dashed circle (`dashed`) | Check (`'check'`) |
| Label (`label`) | The visible text. Matches Badge (`label`); Blade uses `children`. | Text | — | `'All explained'` |
| Tone (`tone`) | Deprecated single prop kept so the 153 existing instances look the same. When it is not `none` it overrides `color` and `icon`. | Choice | `none`, `ok`, `warn`, `wait`, `partial`, `ready`, `todo` | `'none'` |

Old `tone` to new pair: `ok` = positive + check, `warn` = notice + warning, `wait` = neutral + clock, `partial` = neutral + half, `ready` = information + half, `todo` = neutral + dashed. The old `plain` value is gone; the app never used it.

Not built: Blade's `size` and `emphasis`. This app uses one size (13 px) and one emphasis (intense). `accessibilityLabel` is not needed because the label is visible.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Icon, positive | Feedback / Icon / Positive / Intense → `--feedback-icon-positive-intense` | Check, stroke 1.6. |
| Icon, notice | Feedback / Icon / Notice / Intense → `--feedback-icon-notice-intense` | Warning triangle. |
| Icon, information | Feedback / Icon / Information / Intense → `--feedback-icon-information-intense` | Half circle, stroke and fill. |
| Icon, neutral | Surface / Icon / Gray / Subtle → `--surface-icon-gray-subtle` | Clock, half circle, dashed circle. |
| Label, positive | Feedback / Text / Positive / Intense → `--feedback-text-positive-intense` | |
| Label, notice | Feedback / Text / Notice / Intense → `--feedback-text-notice-intense` | |
| Label, information | Surface / Text / Gray / Normal → `--surface-text-gray-normal` | Blue marks the icon only. |
| Label, neutral | Surface / Text / Gray / Subtle → `--surface-text-gray-subtle` | |
| Icon size | 14 × 14, stroke 1.3 (check 1.6, dashed 1.1 with dash 1.8 1.8), round caps | |
| Gap | 6 px | |
| Label type | Inter 13 px / 20 px, weight 400, no wrap | `font-family: var(--font-sans)`. |
| Container, elevation | None: no fill, border or shadow | Flat on purpose: nothing here can be pressed. |

Raw values left in the component: none. The app CSS and SVGs still use hex (`#008236`, `#BB4D00`, `#8A8A8E`, `#B4B4B8`, `#5E6AD2`) that the Paper tokens replace.

## Variations

| Meaning | Colour + icon | Code | Label examples |
|---|---|---|---|
| Done | Positive + check | `color="positive" icon="check"` | Posted · All explained |
| Needs attention | Notice + warning | `color="notice" icon="warning"` | Blocked · Blocked · 2 lines |
| Ready | Information + half | `color="information" icon="half"` | Ready to post |
| In progress | Neutral + half | `color="neutral" icon="half"` | In bank · not posted |
| Waiting | Neutral + clock | `color="neutral" icon="clock"` | Waiting on 3 sales |
| Not started | Neutral + dashed | `color="neutral" icon="dashed"` | Not built |

## States

A static label: no hover, focus, pressed, selected, disabled or loading state.

| State | Behaviour |
|---|---|
| Default | The only state. Flat, no shadow. |
| Hover | No change. |
| Focus | Not focusable, not in the tab order. |

## Usage guidelines

### Status, not action

**Do** Use it to show where a record stands.
**Don't** Use it as a button, filter or tab.

### Shape, word and colour

**Do** Keep one colour and icon pair for one meaning across every list, detail page and side panel.
**Don't** Show a status by colour alone, or use green for something that is not finished.

### Weight

**Do** Use an Indicator in a table cell, where many repeat.
**Don't** Add a tint, border or shadow. Use a Badge when one status needs weight.

## Content guidelines

One to four words naming the status in plain words (Posted, Ready to post, Blocked). A count or reference follows after a dot (`Blocked · 2 lines`). One line, never wraps.

## Platforms

Web only. It hugs its content and sits left in the cell.

## Accessibility

- Plain text with a status meaning; no `role` needed in a static list. Use `role="status"` on a wrapper only when the status changes on screen without a reload.
- The icon repeats the label, so it is `aria-hidden="true"`.
- Not focusable and no `aria-pressed`.
- Colour is never the only cue: each status has its own word and shape (WCAG 1.4.1).

### Colour contrast

Measured from the token values against WCAG 2.2: 4.5:1 for label text, 3:1 for icons. Surfaces: white (`--surface-background-gray-intense`), zinc-50, zinc-100.

| Part | Style | White | zinc-50 | zinc-100 | Target | Result |
|---|---|---|---|---|---|---|
| Positive label | `--feedback-text-positive-intense` (green-800 #016630) | 7.13 | 6.83 | 6.49 | 4.5 | Pass |
| Positive icon | `--feedback-icon-positive-intense` | 4.94 | 4.73 | 4.49 | 3 | Pass |
| Notice label and icon | `--feedback-text/icon-notice-intense` (#973C00) | 7.09 | 6.76 | 6.45 | 4.5 / 3 | Pass |
| Information icon | `--feedback-icon-information-intense` (#155DFC) | 5.35 | 5.12 | 4.88 | 3 | Pass |
| Information label | `--surface-text-gray-normal` | above 15 | | | 4.5 | Pass |
| Neutral label | `--surface-text-gray-subtle` (#52525C) | 7.7 | 7.3 | 7.0 | 4.5 | Pass |
| Neutral icon | `--surface-icon-gray-subtle` (#8A8A93) | 3.42 | 3.28 | 3.11 | 3 | Pass (narrow margin) |

Fix made: the dashed (not started) icon used `--surface-icon-gray-muted` (#9F9FA9), 2.62:1 on white, which fails 3:1. It now uses `--surface-icon-gray-subtle`, the lightest passing token. The app's `#B4B4B8` for the same icon is 1.9:1 and fails too.

Token changed 2026-12-17: `--feedback-text-positive-intense` moved from green-700 (4.499:1 on zinc-100, failed) to green-800 (6.49:1).

## Design reasoning

The context is finance operations: scanning a column of journals, payouts and matches for the ones that still need the user.

### Choosing it

| Situation | Reasoning |
|---|---|
| Status in a table cell | An Indicator is an icon and a word with nothing behind it. Forty tinted pills in a column read as a stripe chart; a line icon and a word scan as a list. A Badge is for one status that needs weight. |
| Something to press | A filter chip toggles a filter, a SegmentedControl switches a view, Tabs move between pages. A pressable thing lifts; a label never does (NN/g signifiers). |

### Per part

| Part | Reasoning |
|---|---|
| Icon | The shape is the first cue, so the status survives colour blindness and greyscale print (WCAG 1.4.1). A thin 14 px line keeps it from outweighing the word. |
| Gap | 6 px, close enough to read icon and word as one unit. |
| Label | 13 px Inter, the size of the row text. One line, so a status never makes a row taller. |

### Per state

| State | Reasoning |
|---|---|
| Default | No shadow: a lift would promise a click that does nothing. |
| Hover | No change, so it does not signal an action it does not have. |
| Focus | None: a label is not a control and a tab stop with nothing to do is noise. |

### Feedback

Shape, word and colour together. One colour keeps one meaning across the app: green done, amber needs the user, blue ready for the user, grey waiting or not started. Red is not used, because an unposted day is work to do, not an error.

## App versus spec

- The app's "ready" icon is indigo `#5E6AD2`; the spec uses the information-blue token (`#155DFC`) for the icon and plain text colour for the label.
- The app draws the unposted half circle at r 5.3 in `#8A8A8E`; the spec uses r 5.3 in `--surface-icon-gray-subtle` for every half circle (the old Paper partial icon was r 5).
- App SVGs use raw hex; Paper uses Tier 2 tokens.

## Gaps

- `size` and `emphasis` are not built (Blade has them).
- `tone` is a deprecated prop kept for the existing instances; remove it after the screens move to `color` and `icon`.

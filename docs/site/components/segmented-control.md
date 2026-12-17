# SegmentedControl

Source: Paper file "Charming glow", page "Inputs & Actions", row "SegmentedControl" (boards `_Introduction · SegmentedControl`, `SegmentedControl`, `_Agent Spec · SegmentedControl`). Component: Paper `Cb10`. Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Actions · SegmentedControl".

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| First label (`left`) | Label of the first segment. | Text | — | `'Not matched'` |
| First count (`leftCount`) | Count after the first label. | Text | — | `'1'` |
| Second label (`right`) | Label of the second segment. | Text | — | `'Matched'` |
| Second count (`rightCount`) | Count after the second label. | Text | — | `'4'` |
| Selected (`active`) | Which segment is the raised thumb. | Choice | First (`left`), Second (`right`) | First (`'left'`) |
| Width (`width`) | Track width in px. Segments split it equally. | Number | — | `328` |
| Hover item (`hoverItem`) | Shows the hover state on one segment (canvas only). | Choice | None (`none`), First (`left`), Second (`right`) | None (`'none'`) |
| Focus item (`focusItem`) | Shows the focus ring on one segment (canvas only). | Choice | None (`none`), First (`left`), Second (`right`) | None (`'none'`) |

Notes from the component code: the component holds exactly two segments. The selected value, the change handler and `aria-label` are app code. There is no Disabled or Pressed state yet.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Track | Surface / Background / Gray / Subtle → `--surface-background-gray-subtle`; radius Input → `--radius-input` | Flat, 2 px padding, no shadow. |
| Selected thumb | Surface / Background / Gray / Intense → `--surface-background-gray-intense`; radius Control → `--radius-control` | White, raised. |
| Thumb shadow | Elevation / Mid raised and Low → `0 1px 2px var(--elevation-mid-raised), 0 0 0 0.5px var(--elevation-low)` | The approved rule: the selected thumb is raised, the track is flat. |
| Hover fill | Interactive / Background / Gray / Faded / Highlighted → `--interactive-background-gray-faded-highlighted` | Unselected segment only. |
| Label | Surface / Text / Gray / Normal (selected, hover) · Subtle (rest) → `--surface-text-gray-normal`, `--surface-text-gray-subtle` | Inter Medium 13 px, 20 px line. |
| Count | Surface / Text / Gray / Muted → `--surface-text-gray-muted`; Subtle on hover → `--surface-text-gray-subtle` | Geist Mono 11 px, gap 6. Hover uses Subtle so it keeps 4.5:1 on the hover fill. |
| Focus ring | Focus ring / Neutral → `--focus-ring-neutral` | `0 0 0 3px`, no gap, on the focused segment. |

Sizes: track 32 px, segments 28 px, width 328 px by default.

## Variations

Preview: the control at 292 px and 240 px wide, with the first and then the second segment selected.

| Width | Code | Use |
|---|---|---|
| Wide | `width={328}` (default) | Side panels such as the bank day panel. |
| Narrow | `width={240}` | Toolbars and card headers. |

Not covered yet: more than two segments (the app's "By source" switch has four), and icon-only segments (the Books "Table / Side by side" switch).

## Usage guidelines

### Same data, other view

**Do** Switch between views of the same data, such as Not matched and Matched lines.
**Don't** Use it to move between pages (Tabs) or to filter a list (Chips).

### Instant choice

**Do** Apply the selection on change.
**Don't** Add a submit or confirm step.

### Short options

**Do** Use two to five options, one or two words each, in equal-width segments.
**Don't** Size a segment to its label or hide options in a menu.

## Content guidelines

Labels are short nouns for the view (Not matched, Matched). Counts are optional, current, and read with the label. Keep both labels the same part of speech.

## Platforms

### Desktop
Fits a side panel or toolbar. Hover fill appears on unselected segments.

### Tablet
Same as desktop.

### Mobile
Same control at full container width. Keep to two or three options so labels do not wrap. Touch target is the 28 px segment inside a 32 px track, so give the control extra vertical margin.

## Accessibility

### Meaning
Use a radio group: `role="radiogroup"` with an `aria-label`, each segment `role="radio"` with `aria-checked`. It switches one view in place and does not own separate panels, so it is not a tablist. Use `role="tablist"` and `aria-controls` only when each segment owns its own panel (the bank lines panel in the app does today).

### Keyboard

| Key | What happens |
|---|---|
| Tab | Moves focus into the group, onto the selected segment. Only one segment is a tab stop (`tabindex="0"`, the rest `-1`). |
| Left and Right | Move focus to the previous or next segment and select it. Wraps at the ends. |
| Home and End | Select the first or last segment. |
| Space | Selects the focused segment. |

### Colour contrast

Measured on the real styles, against the WCAG 2.2 targets: 4.5:1 for text, 3:1 for component boundaries and focus indicators.

| Part | Styles | Ratio | Target | Result |
|---|---|---|---|---|
| Selected label on thumb | `--surface-text-gray-normal` on `--surface-background-gray-intense` | 17.72:1 | 4.5:1 | Pass |
| Unselected label on track | `--surface-text-gray-subtle` on `--surface-background-gray-subtle` | 7.02:1 | 4.5:1 | Pass |
| Hover label | `--surface-text-gray-normal` on `--interactive-background-gray-faded-highlighted` | 13.96:1 | 4.5:1 | Pass |
| Count on thumb / on track | `--surface-text-gray-muted` on white / zinc-100 | 5.28:1 / 4.80:1 | 4.5:1 | Pass |
| Count on hover fill | `--surface-text-gray-subtle` on `--interactive-background-gray-faded-highlighted` | about 6.4:1 | 4.5:1 | Pass (was 4.16:1 with Muted, fixed by switching to Subtle) |
| Thumb fill vs track | `--surface-background-gray-intense` vs `--surface-background-gray-subtle` | 1.10:1 | 3:1 | Decorative. The selected state is carried by the bold, near-black label (17.72:1), so the thumb is not the only cue (WCAG 1.4.1 / 1.4.11) |
| Thumb edge vs track | Elevation / Low ring over track vs track | 1.13:1 (shadow lift 1.37:1) | 3:1 | Pass by redundant cue: the selected label is semibold (600) and near-black (17.72:1) versus regular-weight grey on the track (7.02:1), so selection is readable without the thumb edge. The raised thumb stays as approved |
| Focus ring | `--focus-ring-neutral` on `--surface-background-gray-intense` / on zinc-100 | 3.42:1 / 3.11:1 | 3:1 | Pass |

A passing option for the thumb edge exists with current tokens (`--interactive-border-gray-underline`, zinc-450, 3.1:1 on the track), but a 1 px dark ring around the thumb changes the approved look, so it needs a decision.

## Design reasoning

Why the control looks and behaves the way it does. The context is finance operations: the same bank day seen as lines still to match or lines already matched.

### Choosing it

| Situation | Reasoning |
|---|---|
| Same data, other view | The page and records stay the same; only the cut changes. That is a segmented control. Pages are Tabs, filters are Chips. |
| Two to five options | All visible at once, so the choice costs one glance (Hick's law). Past five, or with long labels, use a menu. |

### Per part

| Part | Reasoning |
|---|---|
| Track | Flat and faded, a recess. Only the thumb looks movable, and the track groups the options as one decision. |
| Thumb | Raised white surface, the "you are here" signifier. It slides rather than recolours, so a change is noticed in peripheral vision. Follows the elevation rule: what you act on lifts, the surface around it does not. |
| Label | Short noun, 13 px medium. Selected and hover use normal text, others subtle, so the current choice is the strongest word. |
| Count | Muted mono after the label. A quiet fact about each view that never competes with the label. |
| Equal widths | The eye does not rank options by size. |

### Per state

| State | Reasoning |
|---|---|
| Default | Unselected segments are quiet text on the track. |
| Selected | Raised thumb with a 0.5 px edge. |
| Hover | Grey fill and darker text say the segment can be chosen, without previewing the thumb, which would blur what is selected. |
| Focus | The standard 3 px ring, no gap, on the focused segment. Arrow keys move focus and selection together. |

### Feedback

Selection applies instantly. There is no submit, since switching a view changes nothing in the books and can be undone with one click. The thumb moving is the only confirmation needed.

## Gaps

- Only two segments; the template and app need two to five (`items` array).
- No Disabled or Pressed state.
- No icon-only segments (Books "Table / Side by side").
- Selected state: thumb raised (approved elevation) plus a semibold label, so the state never depends on the low-contrast thumb edge alone.
- Empty counts leave a 6 px gap, so a label-only control is not centred exactly.

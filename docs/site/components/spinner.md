# Spinner

Source: Paper file "Charming glow", page "Display & Navigation", row "Spinner" (boards `_Introduction · Spinner`, `Spinner`, `_Agent Spec · Spinner`). Component: Paper `Cb1L`. Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Display · Spinner".

**What it is.** A thin ring with a short arc that turns while the page waits: a search that is running (`SearchInput` loading), a table that is reloading, a button that is waiting for the server. A status, never a control. Names and props follow Razorpay Blade (**Spinner**: `size`, `color`, `accessibilityLabel`). The earlier three-dot loader is replaced by the ring.

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Size (`size`) | Ring size. Blade prop and names, this app's pixels. | Choice | Small 12 (`small`), Medium 16 (`medium`) | Medium (`'medium'`) |
| Color (`color`) | The surface it sits on. Blade prop; three of Blade's values. | Choice | Neutral (`neutral`), On primary (`onPrimary`), White (`white`) | Neutral (`'neutral'`) |
| Accessibility label (`accessibilityLabel`) | Announced by screen readers (`aria-label`). Blade prop. | Text | — | `'Loading'` |
| Tone (`tone`) | Deprecated, replaced by `color`. Read only when `color` is neutral. | Choice | `neutral`, `onPrimary` | `'neutral'` |
| Frame (`frame`) | Deprecated, no effect. It lit one of three dots. 12 Components-page instances still pass it, so it stays. | Choice | `0`, `1`, `2` | `0` |

`sm` and `md` are still accepted for `size` (deprecated aliases).

Not built: Blade's `large` and `xlarge` sizes, `label`, `labelPosition` and the other colours. The wait text is written beside the ring.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Arc, neutral | Surface / Icon / Gray / Subtle → `--surface-icon-gray-subtle` | zinc-450 |
| Track, neutral | Surface / Border / Gray / Normal → `--surface-border-gray-normal` | zinc-200, decorative |
| Arc, on primary | Interactive / Text / On Primary / Normal → `--interactive-text-on-primary-normal` | lime-1000. Track is the same stroke at opacity 0.25. |
| Arc, white | Surface / Icon / Static White / Normal → `--surface-icon-static-white-normal` | Track is the same stroke at opacity 0.25. |
| Size | 12 / 16 px square, no shrink | |
| Stroke | 1.5 px, round caps | Raw value, no stroke token. |
| Arc length | a quarter of the circumference, from 12 o'clock | |
| Motion | 0.8 s per turn, linear, infinite | `prefers-reduced-motion: reduce` gives no animation. |

## Variations

| Meaning | Props | Code |
|---|---|---|
| Input loading | Small, neutral | `<Spinner size="small" />` |
| Waiting primary button | Small, on primary | `<Spinner size="small" color="onPrimary" />` |
| Panel or empty state | Medium, neutral | `<Spinner />` |
| Dark fill | Medium, white | `<Spinner size="medium" color="white" />` |

## States

| State | Behaviour |
|---|---|
| Animating | The only state. One turn every 0.8 s. |
| Reduced motion | A static ring. The text beside it carries the message. |
| Hover, focus, pressed, disabled | None. Not focusable, not in the tab order. |

## Usage guidelines

### When to show it

**Do** Show it for a wait of a second or more, with the text of what is loading beside it.
**Don't** Show it for a shorter wait, or for a task with known progress (use ProgressRing).

### Colour

**Do** Match `color` to the fill under it.
**Don't** Colour it for success or error. A wait has no verdict.

### Not a control

**Do** Keep it a status beside the thing that is loading.
**Don't** Make it a button or put a click on it. Cancel is a separate control.

## Content guidelines

Write what is loading in the text beside it ("Posting journal", "Loading payouts"). `accessibilityLabel` should say the same thing when the visible text does not.

## Platforms

Web only. A fixed square that never shrinks.

## Accessibility

- `role="status"` and `aria-label` (default `Loading`); the status role is polite, so it is read once.
- Track and arc are decoration inside it.
- Not focusable. Inside a button, the button takes the standard focus ring.
- Motion is never the only cue: under `prefers-reduced-motion: reduce` the ring is still and the text carries the message (WCAG 2.3.3).

### Colour contrast

Measured from the token values against WCAG 2.2, 3:1 for the arc (non-text).

| Part | Style | White | zinc-50 | zinc-100 | Fill | Target | Result |
|---|---|---|---|---|---|---|---|
| Neutral arc | `--surface-icon-gray-subtle` (#8A8A93) | 3.42 | 3.28 | 3.11 | | 3 | Pass |
| On primary arc | `--interactive-text-on-primary-normal` (#1A250B) on lime-300 (#BFE672) | | | | 11.25 | 3 | Pass |
| White arc | `--surface-icon-static-white-normal` on `--surface-background-gray-inverse` (#09090B) | | | | 19.9 | 3 | Pass |
| Neutral track | `--surface-border-gray-normal` (#E4E4E7) | 1.27 | | | | none | Decorative |

No token change was needed.

## Design reasoning

The context is finance operations: the user must know whether something is still being done before posting or leaving.

### Choosing it

| Situation | Reasoning |
|---|---|
| Colour | It comes from the fill under the ring, not from the mood of the message, so the arc keeps 3:1 against what it sits on (WCAG 1.4.11). A coloured spinner would suggest a verdict. |
| Size | 12 px sits in a 28 px button or row without changing its height; 16 px has room in an input or a panel. |

### Per part

| Part | Reasoning |
|---|---|
| Track | A faint full circle so a quarter of a ring reads as a ring that turns, not a stray curve. |
| Arc | A quarter of the circle in 1.5 px, the one moving part. |
| Placement | At the point of the wait, in the icon slot, so the control keeps its width. |

### Per state

| State | Reasoning |
|---|---|
| Animating | A steady linear turn reads as work in progress; an ease would read as something about to change. |
| Reduced motion | A still ring plus text. Motion can make some users unwell. |

### Feedback

Only the motion. Short waits show nothing, so the screen does not flicker; long waits get text.

## App versus spec

- The app's `.rp-spin` (`app/reports.css:146`) is an 11 px ring: `border: 1.5px solid #d8d8db`, top border `#5f8f1c`, `animation: rp-rot .8s linear infinite`. The spec ring is 12 or 16 px, arc `--surface-icon-gray-subtle` (3.4:1 on white; `#5f8f1c` is about 3.6:1, `#d8d8db` track about 1.4:1), track `--surface-border-gray-normal`.
- The app's CSS ring uses a border, the spec an SVG circle with a dash arc; the look matches at the same size.
- Reduced motion: `reports.css:125` sets `animation: none !important` for `.rp-spin`, the same as the spec.
- App CSS uses raw hex; Paper uses Tier 2 tokens.

## Gaps

- No stroke-width token (1.5 px) and no tokens for the 0.25 track opacity.
- No faded variants of the on-primary and static-white tokens; the track uses opacity.
- `tone`, `frame`, `sm` and `md` are deprecated and kept for existing instances (12 on the Components-page Spinner matrix and 1 in SearchInput "Row / loading", 1 in the Data Table loading overlay).
- A Button loading state is not documented: no Button instance with loading exists in Paper yet, so the Examples show a hand-built lime pill with the Spinner.

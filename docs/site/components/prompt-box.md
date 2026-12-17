# PromptBox

Source: Paper file "Charming glow", page "Inputs & Actions", row "PromptBox" (boards `_Introduction · PromptBox`, `PromptBox`, `_Agent Spec · PromptBox`). Component: Paper `Cb17`. Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Inputs · PromptBox". Blade has no prompt box. Names follow Razorpay Blade's TextArea (`value`, `placeholder`, `isDisabled`, `validationState`, `errorText`, `numberOfLines`) and its `isLoading` convention. `source` and `period` are app-specific.

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Value (`value`) | The typed question. A non-empty value activates the send button. | Text | — | empty |
| Placeholder (`placeholder`) | Example request shown while empty. | Text | — | `'Ask Ronin for a report, e.g. Amazon fees as a share of sales, by month'` |
| Source pill (`source`) | App-specific context pill: where Ronin reads from. Not in Blade. | Text | — | `'NetSuite · 4 channels'` |
| Period pill (`period`) | App-specific context pill: how often the report is rebuilt. Not in Blade. | Text | — | `'Monthly'` |
| Validation (`validationState`) | Error styling. Blade's TextArea also has success; this app has no use for it. | Choice | None (`none`), Error (`error`) | None |
| Error text (`errorText`) | Message under the box when validation is Error. | Text | — | empty |
| Disabled (`isDisabled`) | Flat grey box, faded text, no shadow, no hover, no focus. | Switch | — | Off |
| Loading (`isLoading`) | Ronin is working: read-only input, loader in the send button, placeholder reads "Ronin is working…" when empty. | Switch | — | Off |
| State (`state`) | Canvas only, not a Blade prop. In code it comes from `:hover` and `:focus-within`. Renamed from `focused` to `focus`. | Choice | Default (`default`), Highlighted (`highlighted`), Focus (`focus`) | Default |
| Lines (`numberOfLines`) | Code only. Textarea rows: 2 on the Ask Ronin page, 1 in the side panel. | Number | — | 2 |
| On submit (`onSubmit`) | Behaviour. Enter or the send button. App code, no Paper control. | — | — | — |

Attach and dictate are real IconButton instances (ghost, 28 px). Their behaviour (`onAttach`, `onDictate`) is app code. Send is drawn in the component because IconButton has no dark filled variant.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Fill | Surface / Background / Gray / Intense → `--surface-background-gray-intense` | White. |
| Border | Interactive / Border / Gray / Default → `--interactive-border-gray-default`; radius Popover → `--radius-popover` | 1 px. Decorative. |
| Resting shadow | `0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)` | Allowed rgba exception. |
| Highlighted border | Interactive / Border / Gray / Highlighted → `--interactive-border-gray-highlighted` | Hover. Also the border on focus. |
| Focus ring | `0 0 0 2px var(--surface-background-gray-intense), 0 0 0 4px var(--focus-ring-neutral)` | Standard ring, then the soft shadow. |
| Question | Surface / Text / Gray / Normal → `--surface-text-gray-normal` | 15 px / 22 px. |
| Placeholder | Surface / Text / Gray / Muted → `--surface-text-gray-muted` | |
| Pill text and icons | `--surface-text-gray-subtle`, `--surface-icon-gray-subtle` | 13 px text, 14 px icons. |
| Attach, dictate | Interactive / Icon / Gray / Normal → `--interactive-icon-gray-normal` | IconButton, 16 px icon. |
| Send idle | Border `--interactive-border-gray-default`, arrow `--surface-icon-gray-subtle` | Transparent fill. |
| Send active | Fill and border `--interactive-background-gray-intense`; arrow `--surface-background-gray-intense` | Only with a question. |
| Send hover | `--interactive-background-gray-intense-highlighted` | Not previewed on the canvas. |
| Loader | `--surface-icon-gray-subtle` | In the send button. |
| Error | Border `--feedback-border-negative-intense`; message `--feedback-text-negative-intense` | 12 px / 16 px message, 4 px under the box. |
| Disabled | `--interactive-background-gray-disabled`, `--interactive-border-gray-disabled`, `--interactive-text-gray-disabled`, `--interactive-icon-gray-disabled` | No shadow. |

Layout: padding 14 16 12, gap 18 between text and footer, footer gap 20, 760 px wide on the Ask Ronin page. One size.

## Variations

| Content | Code | Use |
|---|---|---|
| Empty | no `value` | Start of the page: placeholder gives an example. |
| With a question | `value="…"` | Send fills dark. |
| Working | `isLoading` | Ronin is building the report. |

Not covered yet: the smaller composer in the report side panel (14 px text, one row, one context pill) and the "Mode" tab above the box.

## Usage guidelines

### One box, one task

**Do** Use one prompt box per page and make it the main task.
**Don't** Add a second dark or lime button inside the box. Send is the only strong mark.

### Show what is possible

**Do** Use a real example request as the placeholder, and keep send an outline until there is text.
**Don't** Let the box accept a second request while Ronin is working.

### Say how to fix it

**Do** Put the fix in `errorText`, next to the box.
**Don't** Rely on the red border alone.

## Content guidelines

The placeholder is a real example request, not an instruction ("Ask Ronin for a report, e.g. Amazon fees as a share of sales, by month"). The busy wording is "Ronin is working…". Error messages are one short sentence in sentence case with a full stop that says what to fix ("Pick a month to report on."). Pills are short noun phrases.

## Platforms

### Desktop
Up to 760 px wide, centred on the Ask Ronin page.

### Tablet
Same, fills the column.

### Mobile
Full container width. Context pills may truncate. Hide dictate if the platform provides its own.

## Accessibility

### Meaning
Wrap in a form. The textarea needs an accessible name (`aria-label="Describe a report"`). With error set `aria-invalid="true"` and `aria-describedby` pointing at the message id (`role="alert"`). Attach and dictate carry `aria-label`s. Send is `type="submit"` with `aria-label="Send"` and the native `disabled` attribute while empty or busy. The loader is `aria-hidden`; set `aria-busy="true"` on the box while loading. Pills are plain text.

### Keyboard

| Key | What happens |
|---|---|
| Tab | Text, attach, dictate, send. |
| Enter | Sends (does nothing when empty). |
| Shift+Enter | New line. |

### Colour contrast

Measured on the real styles, against WCAG 2.2: 4.5:1 for text, 3:1 for icons and focus.

| Part | Styles | Ratio (white / zinc-50 / zinc-100) | Target | Result |
|---|---|---|---|---|
| Question | `--surface-text-gray-normal` | 17.72 / 16.97 / 16.12 | 4.5:1 | Pass |
| Placeholder | `--surface-text-gray-muted` | 5.28 / 5.05 / 4.80 | 4.5:1 | Pass |
| Pill text | `--surface-text-gray-subtle` | 7.72 / 7.40 / 7.02 | 4.5:1 | Pass |
| Pill icons, idle send arrow, loader | `--surface-icon-gray-subtle` | 3.42 / 3.28 / 3.11 | 3:1 | Pass |
| Attach, dictate | `--interactive-icon-gray-normal` | 7.72 / 7.40 / 7.02 | 3:1 | Pass |
| Send active | `--interactive-background-gray-intense` vs white; white arrow | 17.72 / 17.72 | 3:1 | Pass. Hover (`…-intense-highlighted`) arrow 10.44 |
| Focus ring | `--focus-ring-neutral` | 3.42 / 3.28 / 3.11 | 3:1 | Pass |
| Error border | `--feedback-border-negative-intense` | 4.77 / 4.57 / 4.34 | 3:1 | Pass |
| Error message | `--feedback-text-negative-intense` | 6.42 / 6.15 / 5.84 | 4.5:1 | Pass (12 px text) |
| Box border, idle send outline | `--interactive-border-gray-default` | 1.27 / 1.22 / 1.15 | 3:1 | Decorative. The box is identified by its text, shadow and the icons inside, not by the outline (same decision as SearchInput) |
| Disabled | `--interactive-text-gray-disabled` etc. | below 4.5:1 | — | Exempt |

## Design reasoning

Why the box looks and behaves the way it does. The context is finance operations: asking Ronin to build a report from posted data, an action with a cost.

### Choosing the content state

| Situation | Reasoning |
|---|---|
| Empty, typed, working | A request builds a report, so sending should be deliberate. The send button is an outline until there is text, fills dark when sending is possible and shows a loader while Ronin works. An inactive action shown as active invites a click that does nothing (Hick's law). |

### Per part

| Part | Reasoning |
|---|---|
| Box | One bordered shape groups text, pills and buttons into one message. The soft shadow, not a heavy border, marks it as the page's main task. |
| Input | Leads in reading order. The muted example placeholder shows the level of detail expected. |
| Context pills | Qualify the question, so they sit under it and quieter than it. |
| Attach and dictate | Light grey IconButtons so only one mark is strong. |
| Send | Last in the bottom row, where reading ends and the hand finishes; round to read as the single action (Fitts's law, visual hierarchy). |
| Error message | Under the box in red, naming the fix, so colour is never the only signal. |

### Per state

| State | Reasoning |
|---|---|
| Default | Quiet box. |
| Highlighted | Only the border darkens one step. |
| Focus | The standard grey ring around the whole box, because text, pills and buttons form one field. |
| With a question | Send fills dark. |
| Loading | Loader in send, "Ronin is working…" wording. |
| Error | Red border plus a message. |
| Disabled | Flat grey, faded. |

### Feedback

The report that follows is the real feedback. On the box itself, focus is the one loud state; loading and error are shown inside the box and under it.

## Gaps

- The app's `.wb-box` and `.rn-composer` have no focus ring (only a darker border), no error state and no highlighted-border step.
- App colours are raw (`#e4e4e6`, `#cfcfd2`, `#1b1b1b`); the spec uses Tier 2 tokens. The app radius is 16 px and the token `--radius-popover` is the closest.
- The side-panel composer (`.rn-composer`, 14 px, one row) is not built in Paper.
- Send hover has no canvas preview (no `state` for the send button).
- The attach and dictate icons come from IconButton; `Icon` has no `mic` or `send` glyph, so those two are drawn inline in the component.

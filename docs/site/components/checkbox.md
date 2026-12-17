# Checkbox

Source: Paper file "Charming glow", page "Inputs & Actions", row "Checkbox" (boards `_Introduction · Checkbox`, `Checkbox`, `_Agent Spec · Checkbox`). Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Inputs · Checkbox". Names follow Razorpay Blade (Checkbox).

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Checked (`isChecked`) | Controlled value. In Paper the box is checked when `isChecked` or `defaultChecked` is on. | Switch | — | Off |
| Initially checked (`defaultChecked`) | Initial value for an uncontrolled box. | Switch | — | Off |
| Indeterminate (`isIndeterminate`) | Shows a dash for a partly selected group. Wins over the check. | Switch | — | Off |
| Disabled (`isDisabled`) | Flat grey box, faded label, no hover, no focus. | Switch | — | Off |
| Required (`isRequired`) | Red asterisk after the label. | Switch | — | Off |
| Validation (`validationState`) | Error styling. Blade's Checkbox has no success state. | Choice | None (`none`), Error (`error`) | None |
| Size (`size`) | Box 16 px or 14 px. | Choice | Small (`small`), Medium (`medium`) | Medium |
| State (`state`) | Canvas only, not a Blade prop. In code it comes from `:hover` and `:focus-visible`. | Choice | Default (`default`), Highlighted (`highlighted`), Focus (`focus`) | Default |
| Help text (`helpText`) | Hint under the label. Replaced by the error text on error. | Text | — | empty |
| Error text (`errorText`) | Message under the label when validation is Error. | Text | — | empty |
| Label (`children`) | The label. A slot in Paper. | Slot | — | none |
| Name, value (`name`, `value`) | Form data. Code only, no Paper effect. | Text | — | empty |
| On change (`onChange`) | Behaviour. App code, no Paper control. | — | — | — |

Blade shows the required mark through `necessityIndicator`; Paper always shows the asterisk when `isRequired` is on.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Box fill | Interactive / Background / Gray / Default → `--interactive-background-gray-default` | White. |
| Box border | Interactive / Border / Gray / Intense → `--interactive-border-gray-intense` | 1 px, zinc-450, 3.42:1 on white. |
| Box radius | Keycap → `--radius-keycap` | 4 px, as in the app. |
| Hover | Border Interactive / Border / Gray / Intense / Highlighted → `--interactive-border-gray-intense-highlighted`; fill Interactive / Background / Gray / Highlighted → `--interactive-background-gray-highlighted`; checked fill Interactive / Background / Primary / Intense / Highlighted → `--interactive-background-primary-intense-highlighted` | Empty box gets a darker edge and a wash; a checked box deepens its green (lime-700). |
| Checked fill | Interactive / Background / Primary / Intense → `--interactive-background-primary-intense` | lime-600; passes 3:1. |
| Mark | Surface / Icon / Static white / Normal → `--surface-icon-static-white-normal` | 2 px stroke tick or dash. |
| Focus ring | `0 0 0 2px var(--surface-background-gray-intense), 0 0 0 4px var(--focus-ring-neutral)` | On the box only. |
| Label | Surface / Text / Gray / Normal → `--surface-text-gray-normal` | 14 px / 20 px (small 12 px / 16 px). |
| Help text | Surface / Text / Gray / Muted → `--surface-text-gray-muted` | 12 px / 16 px. |
| Error | Feedback / Border / Negative / Intense → `--feedback-border-negative-intense` | Unchecked border and checked fill. |
| Error text, required mark | Feedback / Text / Negative / Intense → `--feedback-text-negative-intense` | |
| Disabled | `--interactive-background-gray-disabled`, `--interactive-border-gray-disabled`, `--interactive-text-gray-disabled` | Checked fill is the disabled border colour with a white mark. |

Sizes: medium box 16 px, glyph 12 px, label 14 px. Small box 14 px, glyph 10 px, label 12 px. Gap 8 px. The box is centred on the first line of the label.

## Variations

Preview: both sizes, each unchecked, checked and indeterminate, with a label.

| Size | Code | Use |
|---|---|---|
| Medium | `size="medium"` (default) | Forms, filters, settings, confirmations. |
| Small | `size="small"` | Dense lists: bank line rows, filter menu rows. This is the size the app uses today. |

## Usage guidelines

### Choose the right control

**Do** Use a checkbox when the person may pick none, one or several options and applies them later with a button.
**Don't** Use a checkbox for a change that applies immediately (use a switch) or when exactly one option must be picked (use radios).

### Select all

**Do** Show the indeterminate dash on a "select all" box when only some rows are ticked.
**Don't** Leave it empty or checked when the selection is partial.

### Always label

**Do** Write the label as the choice itself, in sentence case: "Include matched lines".
**Don't** Hide the label and rely on the box alone.

## Content guidelines

Labels name the choice, not the action ("Include matched lines", not "Click to include"). Help text is one short sentence without a full stop requirement; error text says what to do ("Confirm before posting") with no "Error:" prefix and no blame.

## Platforms

### Desktop
Medium by default; small inside dense lists.

### Tablet
Same. Keep rows at least 32 px high so the label hit area is comfortable.

### Mobile
Use medium and make the whole row the hit area.

## Accessibility

### Meaning
Native `input type="checkbox"` wrapped by its label, so the whole row toggles. Without a visible label give it `aria-label`. `aria-checked="mixed"` for indeterminate, `aria-required` for required, `aria-invalid="true"` for error, `aria-describedby` pointing at the help or error text. Disabled uses the native `disabled` attribute.

### Keyboard

| Key | What happens |
|---|---|
| Tab / Shift+Tab | Moves focus to and from the box. |
| Space | Toggles. An indeterminate box becomes checked. |

### Colour contrast

Measured on the real styles, against WCAG 2.2: 4.5:1 for text, 3:1 for the box border, the filled box and the focus ring. Backgrounds: white / zinc-50 / zinc-100.

| Part | Styles | Ratio (white / zinc-50 / zinc-100) | Target | Result |
|---|---|---|---|---|
| Label | `--surface-text-gray-normal` | about 17.7:1 on white | 4.5:1 | Pass |
| Help text | `--surface-text-gray-muted` | 5.3:1 / 5.0:1 / 4.8:1 | 4.5:1 | Pass |
| Error text, required mark | `--feedback-text-negative-intense` | 6.42:1 / 6.15:1 / 5.84:1 | 4.5:1 | Pass |
| Unchecked border | `--interactive-border-gray-intense` | 3.42:1 / 3.28:1 / 3.11:1 | 3:1 | Pass |
| Hover border | `--interactive-border-gray-intense-highlighted` | 4.83:1 / 4.6:1 / 4.4:1 | 3:1 | Pass |
| Error border and fill | `--feedback-border-negative-intense` | 4.77:1 / 4.55:1 / 4.34:1 | 3:1 | Pass |
| Focus ring | `--focus-ring-neutral` | 3.42:1 / 3.28:1 / 3.11:1 | 3:1 | Pass |
| Checked fill | `--interactive-background-primary-intense` = lime-600 | 4.0:1 / 3.82:1 / 3.63:1 | 3:1 | Pass |
| White mark on fill | `--surface-icon-static-white-normal` | 4.0:1 | 3:1 | Pass |
| Checked fill, hover | `--interactive-background-primary-intense-highlighted` = lime-700 | 6.2:1 / 5.9:1 / 5.7:1 | 3:1 | Pass |
| Disabled | `--interactive-*-disabled` | below targets | — | Exempt |

## Design reasoning

Why the checkbox looks and behaves the way it does. The context is finance operations: picking bank lines to match, filters, export options.

### Choosing it

| Situation | Reasoning |
|---|---|
| Pick several, apply later | A checkbox does not act on its own, so a separate button carries the consequence. |
| Change applies at once | A switch. A checkbox would hide that the click already did something. |
| Exactly one option | Radios. |

### Per part

| Part | Reasoning |
|---|---|
| Box | Mid-grey outline, because it is the only mark that shows the control exists, so it must reach 3:1 (WCAG 1.4.11). |
| Check, dash | Different shapes plus a fill, so state never relies on colour alone. |
| Label | Part of the hit area, so the target is far bigger than 16 px (Fitts's law). |
| Required mark | At the end of the label so it does not shift the label out of line with other rows. |
| Help / error text | Directly under the label, aligned to the words, so the problem and the field are found in one glance. |

### Per state

| State | Reasoning |
|---|---|
| Default | A quiet white box with a visible outline. |
| Highlighted | A darker edge and a faint wash say the whole row takes a click. |
| Focus | The shared 2 px grey ring with a white gap, readable on grey and green. |
| Disabled | Flat grey, faded label. Used only where the reason is clear. |
| Error | Red outline plus a message, so colour is not the only signal. |

### Feedback

The change itself is the feedback: the mark appears instantly. Errors name the fix next to the field.

## Gaps

- `--radius-cell` (2 px) is documented for checkbox corners, but the app uses 4 px (`--radius-keycap`), so the component uses that.
- App differences: `.cb` (filters and menus) is 14 px with a 1 px #c7c7cc border and a #1a1a1a fill. `.mm input[type=checkbox]` and `.br-check input` (bank rec) are native inputs with `--blade-ink` fill and a 2 px #c7c7ce focus outline (about 1.7:1). The reports slide picker uses the browser's checkbox with `accent-color`. The filter menu box (`.lm-cb`) is hidden until hover and uses a lime fill. None has indeterminate, error, help text or required.
- Paper `state` is canvas-only. `onChange`, `name`, `value` and `accessibilityLabel` are app code.

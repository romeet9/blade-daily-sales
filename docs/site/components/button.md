# Button

Source: Paper file "Charming glow", page "Button", artboards `_Props & Tokens`, `_Variations`, `_Usage Guidelines`, `_Content Guidelines`, `_Platforms`, `_Accessibility`. Component: Paper `Cb2` (icon: `Cb1`). Doc chrome on every artboard: "Weft DSL / Documentation" top bar, "Blade AI" product label, page eyebrow "Button".

## Props & Tokens

The options a Button offers, and the styles it is built from.

### Props

The options you can set on a Button in the Props panel.

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Variant (`variant`) | How much emphasis the button gets. | Choice | Primary (`primary`), Secondary (`secondary`), Tertiary (`tertiary`) | Secondary (`'secondary'`) |
| Size (`size`) | Height of the button. | Choice | Small 28 (`sm`), Medium 34 (`md`) | Medium (`'md'`) |
| State (`state`) | Which interaction state is shown. | Choice | Default (`default`), Hover (`highlighted`), Focus (`focus`), Pressed (`pressed`) | Default (`'default'`) |
| Disabled (`disabled`) | Greys the button out. Overrides State. | Toggle | On (`true`), Off (`false`) | Off (`false`) |
| Loading (`loading`) | Replaces the label with three dots. | Toggle | On (`true`), Off (`false`) | Off (`false`) |
| Label (`label`) | The button text. | Text | — | `'Export'` |
| Meta text (`meta`) | Muted text after the label, such as a time. | Text | — | Empty (`''`) |
| Icon (`icon`) | Optional icon before the label. | Icon | — | Upload icon (`<Icon name="upload" size={14} color="var(--interactive-icon-gray-normal)" />`) |

Notes from the component code: Disabled and Loading are separate settings (as in Razorpay Blade). `loading` uses the disabled fill and sets `min-width: 72px`. Effective state is `disabled || loading ? 'disabled' : state`. Set `icon={null}` for a label-only button.

### Tokens

The styles a Button is built from.

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Container shape | Radius / Pill → `--radius-pill` | Fully rounded on every variant. |
| Primary fill | Interactive / Background / Primary / Default · Highlighted · Disabled → `--interactive-background-primary-default`, `--interactive-background-primary-highlighted`, `--interactive-background-primary-disabled` | Pressed uses Interactive / Border / Primary / Default (`--interactive-border-primary-default`). Focus uses the Highlighted fill. |
| Primary border | Interactive / Border / Primary / Default → `--interactive-border-primary-default` | Disabled blends into the fill (border = `--interactive-background-primary-disabled`). |
| Primary label | Interactive / Text / On primary / Normal → `--interactive-text-on-primary-normal` | Dark text on the lime fill. Disabled label uses `--interactive-text-gray-disabled`. |
| Secondary fill | Interactive / Background / Gray / Default · Highlighted · Faded · Disabled → `--interactive-background-gray-default`, `--interactive-background-gray-highlighted`, `--interactive-background-gray-faded`, `--interactive-background-gray-disabled` | Faded is used when pressed. Focus uses Highlighted. |
| Secondary border | Interactive / Border / Gray / Default · Highlighted · Disabled → `--interactive-border-gray-default`, `--interactive-border-gray-highlighted`, `--interactive-border-gray-disabled` | Highlighted is used on hover and pressed. |
| Tertiary fill | Interactive / Background / Gray / Faded · Faded / Highlighted → `--interactive-background-gray-faded`, `--interactive-background-gray-faded-highlighted` | No fill at rest, no border. (Faded on hover and focus, Faded / Highlighted when pressed; transparent when disabled.) |
| Label | Interactive / Text / Gray / Normal · Disabled → `--interactive-text-gray-normal`, `--interactive-text-gray-disabled` | Inter Medium 13 (`font-family: var(--font-sans)`, 13px/20px, weight 500). |
| Meta text | Surface / Text / Gray / Muted → `--surface-text-gray-muted` | Inter Regular 13 (weight 400). |
| Icon | Interactive / Icon / Gray / Normal · Disabled → `--interactive-icon-gray-normal` (default icon colour in the component), disabled variant | Size 14. |
| Elevation | Elevation / Low · Mid raised · High → `--elevation-low`, `--elevation-mid-raised`, `--elevation-high` | Primary rests on Mid raised and Low; Secondary rests on Low; pressed is an inset shadow; Tertiary has none. |
| Focus ring | Focus ring / Neutral · Primary → `--focus-ring-neutral`, `--focus-ring-primary` | 3 px ring on the focused button, no gap. Primary variant uses the Primary ring; Secondary and Tertiary use Neutral. |

Other values in the component code: loader dots are 5×5 px, gap 3, opacity 1 / 0.6 / 0.3, coloured `--interactive-text-on-primary-normal` (Primary) or `--surface-text-gray-subtle` (others). Height 28 (`sm`) or 34 (`md`); padding `0 10px` (`sm`) or `0 12px` (`md`); gap 6.

## Variations

Different kinds of Button and when to use each one.

### Variant

Primary for the one main action, Secondary for everything else, Tertiary for low-emphasis actions.

Preview: Primary ("Create payout"), Secondary (icon + "Export"), Tertiary ("View details"), all in Medium.

| Variant | Code | Preview label |
|---|---|---|
| Primary | `variant="primary"` | Create payout |
| Secondary | `variant="secondary"` | Export (with upload icon) |
| Tertiary | `variant="tertiary"` | View details |

### Size

Match the size of nearby inputs and controls.

Preview: the same icon + "Export" Secondary button in Small and in Medium.

| Size | Code |
|---|---|
| Small · 28 | `size="sm"` |
| Medium · 34 | `size="md"` |

### Content

A button can show an icon, a label, and meta text after the label.

Preview: three Medium buttons.

| Content | Preview | Code |
|---|---|---|
| Icon and label | Upload icon + "Export" | `icon` (default) + `label="Export"` |
| Label only | "Export" | `icon={null}` + `label="Export"` |
| Label and meta text | "Sync" + "· 08:02" | `label="Sync"` + `meta="· 08:02"` |

### Patterns

Common ways to place buttons together.

Preview: three arrangements.

| Pattern | What the preview shows |
|---|---|
| Cancel and confirm | Secondary "Cancel" next to Primary "Create payout", both Medium. |
| Toolbar | Small Secondary buttons: icon + "Export" and "Filter". |
| Busy action | A Primary button with `loading` on: three dots, no label. |

## Usage guidelines

General rules and advice for using Button in Blade AI products.

### One main action

Only one button in a view should be Primary.

**Do** Use a Primary button for the main action and Secondary for the rest.
Preview: Secondary "Cancel" and Primary "Create payout".

**Don't** Don't make every button Primary. Nothing stands out.
Preview: Primary "Cancel", Primary "Save draft", Primary "Create payout".

### Keep the main action visible

The most important action should never look quiet.

**Do** Use Tertiary for low-emphasis actions next to a stronger one.
Preview: Primary "Save" and Tertiary "View details".

**Don't** Don't make the only important action Tertiary. It gets lost.
Preview: a single Tertiary "Create payout".

### Show that work is happening

Tell people when an action is in progress.

**Do** Show Loading while the action runs. The button keeps its size.
Preview: Primary button with `loading`.

**Don't** Don't leave a Disabled button with no hint why it is off.
Preview: Primary "Create payout" with `disabled`.

## Content guidelines

How to write button labels.

### Short verbs

One or two words, starting with a verb.

**Do** Use "Export" or "Create payout".
Preview: Secondary "Export" and "Create payout".

**Don't** Don't write a sentence on a button.
Preview: a button labelled "Click here to export the report".

### Say what will happen

The label should name the result, not the gesture.

**Do** Use the action and its object, such as "Post journal".
Preview: "Post journal".

**Don't** Don't use vague labels like "OK" or "Submit".
Preview: "Submit" and "OK".

### Keep meta text for extras

Meta text adds context, such as a time. The label must still make sense alone.

**Do** Put a time or count after the label.
Preview: "Sync" + meta "· 08:02".

**Don't** Don't hide the action in the meta text.
Preview: "Now" + meta "· sync the bank feed".

## Platforms

How Button adapts across desktop, tablet and mobile.

### Desktop

1024 and wider.

**Do** Place page actions at the right of the page header. Primary goes last, after the Secondary buttons.
Preview: a 760 px wide "Payouts" page header with, at the right, Secondary icon + "Export", Secondary "Cancel", Primary "Create payout" (all Medium), above a grey content block.

### Tablet

768 to 1023. Same as desktop. Buttons keep their size; move low-emphasis actions into a menu if the header gets tight.

No preview.

### Mobile

Narrower than 768.

**Do** Keep at most two buttons side by side, main action last. Put the rest in a menu. Labels stay short so they do not wrap.
Preview: a 320 px wide "Payouts" screen with Secondary "Cancel" and Primary "Create payout" side by side, above a grey content block.

## Accessibility

Button accessibility.

### Meaning

Every button is announced as a button, with its label as its name. The label must make sense on its own, so meta text is never the only thing that says what the button does.

### Disabled and loading

A Disabled button is announced as unavailable and is skipped by Tab. A Loading button keeps its label for assistive tools and ignores presses until the action ends. Disabled text is exempt from the contrast target.

### Keyboard

How to use a Button without a pointer.

| Key | What happens |
|---|---|
| Tab | Moves focus to the button. Shift and Tab moves back. |
| Enter or Space | Presses the focused button. |

### Colour contrast

Measured on the real styles, against the WCAG 2.2 targets: 4.5:1 for text, 3:1 for borders and icons that carry meaning.

| Part | Styles | Ratio | Target | Result |
|---|---|---|---|---|
| Primary label | Interactive / Text / On primary / Normal on Interactive / Background / Primary / Default (`--interactive-text-on-primary-normal` on `--interactive-background-primary-default`) | 11.25:1 | 4.5:1 | Pass |
| Primary label on hover | Same text on Interactive / Background / Primary / Highlighted (`--interactive-background-primary-highlighted`) | 8.62:1 | 4.5:1 | Pass |
| Secondary label | Interactive / Text / Gray / Normal on Interactive / Background / Gray / Default (`--interactive-text-gray-normal` on `--interactive-background-gray-default`) | 14.89:1 | 4.5:1 | Pass |
| Meta text | Surface / Text / Gray / Muted on Interactive / Background / Gray / Default (`--surface-text-gray-muted` on `--interactive-background-gray-default`) | 5.28:1 (4.80:1 on zinc-100) | 4.5:1 | Pass. Muted is now zinc-550 |
| Secondary border | Interactive / Border / Gray / Default on Surface / Background / Gray / Intense (`--interactive-border-gray-default` on `--surface-background-gray-intense`) | 1.27:1 | 3:1 | Fails. The label still names the button |
| Focus ring | Focus ring / Neutral on Surface / Background / Gray / Intense (`--focus-ring-neutral` on `--surface-background-gray-intense`) | 3.42:1 (3.11:1 on zinc-100) | 3:1 | Pass. Ring is now solid zinc-450, 3px |

## Design reasoning

Why the button looks and behaves the way it does. The context is finance operations: reconciling payouts, posting journals and exporting reports. These are actions with consequences, so the button has to be easy to find, hard to misread and clear about what it did.

### Per variant

| Variant | Reasoning |
| --- | --- |
| Primary | One per view: the action that moves the work forward, such as Post, Ask Ronin or Create payout. Lime fill and the highest lift make it the first thing the eye lands on. A second primary splits attention and slows the decision. It sits last (right) in a row, where reading ends and the hand finishes. |
| Secondary | Everything useful that is not the main path, such as Export, Run now and filters. White fill, a hairline border and a slight lift read as pressable without competing with Primary. Most buttons are secondary, so the page stays calm. |
| Tertiary | Low-stakes and cancel actions. No border or shadow, so it sits back behind the other two. It still has a hover fill, so it is clearly interactive. |

Sizes: Medium (34) is for page-level actions. Small (28) is for dense tables and toolbars, so the row rhythm is not broken. Both keep a click target big enough to hit quickly (Fitts's law). With one clear primary choice the user decides faster (Hick's law).

### Per part

| Part | Reasoning |
| --- | --- |
| Container (pill) | The rounded shape separates actions from the square-cornered data cells and inputs around them, so a button is never mistaken for data. |
| Icon | Sits left of the label. The icon is recognised first and the label confirms it, and consistent left icons make a row scannable. Used only for actions with a well-known symbol. |
| Label | A short verb (Export, Post) says what will happen. Sentence case reads faster. |
| Meta text | Comes after the label, muted. Extra context such as the last run time (08:02) helps the decision without being part of the command. Muted, so the verb stays dominant. It is never the only information. |

### Per state

| State | Reasoning |
| --- | --- |
| Default | The resting lift signals that the button can be pressed. Flat buttons are found more slowly (NN/g flat 2.0 research). |
| Hover | The fill darkens and the lift grows. This is immediate confirmation that the pointer is on target, before the user commits. |
| Focus | A solid 3px grey ring with 3:1 contrast (WCAG) so keyboard users always know where they are. The same ring is used on every control for consistency. |
| Pressed | The shadow turns inset, so the button looks pushed in. This is physical feedback that the press registered. |
| Disabled | Faded and skipped by Tab. The reason should be stated nearby, so the user is not left guessing. |
| Loading | Dots replace the label but the width stays fixed, so nothing jumps. Presses are ignored, which prevents double submits such as posting a journal twice. |

### Feedback

Every press answers within about 100ms: hover, then pressed, then loading, then the result. The user never wonders whether the click worked. Consequential actions, such as Post, show loading and then a confirmation.

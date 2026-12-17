# Link

Source: Paper file "Charming glow", page "Inputs & Actions", row "Link" (boards `_Introduction · Link`, `Link`, `_Agent Spec · Link`). Component: Paper `Cb1C` (arrow icon: `Cb1`, name `linkArrow`). Doc chrome: "Weft DSL / Documentation" top bar, "Blade AI" product label. App classes: `.jd-link` (underlined) and `.jd-card-link` (inline) in `app/globals.css`.

## Props & Tokens

The options a Link offers, and the styles it is built from.

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Label (`label`) | The words of the link. | Text | — | `'View journal'` |
| Variant (`variant`) | Underlined for running copy and tables, Inline for quiet actions in card headers. | Choice | Underlined (`underlined`), Inline (`inline`) | Underlined (`'underlined'`) |
| State (`state`) | Which interaction state is shown. | Choice | Default (`default`), Hover (`highlighted`), Focus (`focus`) | Default (`'default'`) |
| Disabled (`disabled`) | Greys the link out. Overrides State. | Toggle | On (`true`), Off (`false`) | Off (`false`) |
| Show arrow (`showArrow`) | Trailing arrow for links that open another page. | Toggle | On (`true`), Off (`false`) | Off (`false`) |

App-code only (not Paper props): `href` (required), `aria-label`, `aria-current`, `target` and `rel`.

Notes from the component code: effective state is `disabled ? 'disabled' : state`. There is no Pressed state and no visited state. Text is Inter 13 / 20. There is no external-link icon; `linkArrow` only marks "another page".

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Text, Underlined | Surface / Text / Gray / Normal → `--surface-text-gray-normal` | All states except disabled. |
| Text, Inline | Surface / Text / Gray / Subtle · Normal → `--surface-text-gray-subtle`, `--surface-text-gray-normal` | Subtle at rest, Normal on hover and focus. |
| Underline | Interactive / Border / Gray / Underline → `--interactive-border-gray-underline` (rest), Surface / Text / Gray / Normal (hover, focus), Interactive / Border / Gray / Disabled (disabled) | Underlined only. 3 px offset. |
| Inline hover fill | Surface / Background / Gray / Subtle → `--surface-background-gray-subtle` | Radius Control (`--radius-control`), padding 2 px 6 px. |
| Underlined shape | Radius 4 px, padding 0 2 px | Gives the focus ring room. |
| Focus ring | Surface / Background / Gray / Intense → `--surface-background-gray-intense` (2 px gap), Focus ring / Neutral → `--focus-ring-neutral` (2 px) | `0 0 0 2px … , 0 0 0 4px …`. The standard ring. |
| Disabled text | Interactive / Text / Gray / Disabled → `--interactive-text-gray-disabled` | |
| Arrow | Same colour as the text, 12 px, gap 4 px | `linkArrow`. |

## Variations

### Variant

Underlined for running copy and table cells. Inline for a short action at the end of a card header.

| Variant | Code | Typical use |
|---|---|---|
| Underlined | `variant="underlined"` | Source reference in a table cell, journal number in a sentence, Open payout |
| Inline | `variant="inline"` | See all, Show less |

### Arrow

Off by default. On when the link opens another page.

### Patterns

| Pattern | What the preview shows |
|---|---|
| Table cell · source | Underlined link, "Shopify Payments". |
| Running copy | "Posted in JE-2234 on Dec 7" with the link in the sentence. |
| Card header | Title with an Inline "See all" at the end. |
| Leaves the record | Underlined link with arrow, "Open payout". |

## Usage guidelines

### Link or Button

**Do** Use a link to go to another page or record.
**Don't** Use a link, or a button styled as one, to post, export or change data. That is a Button.

### Name the destination

**Do** Write the destination: "Open payout SP-778".
**Don't** Write "click here" or "read more".

### Keep the signifier

**Do** Keep the underline on links inside text and tables.
**Don't** Rely on colour alone, or add a visited colour in a table people revisit.

### Mark another page

**Do** Show the arrow when the link opens another page.
**Don't** Add the arrow to a link that jumps within the same page.

## Content guidelines

- Name where the link goes, or what the user will see: "Open payout", "View journal JE-2234".
- Start with a verb for navigation to a record; use the record name when the link is a reference inside a table ("Shopify Payments").
- One to four words. Inline links in card headers are one or two.
- Sentence case, no full stop. Never a bare URL.
- A link that leaves the app says so in the text or the accessible name: "Stripe dashboard (opens in a new tab)".

## Platforms

### Desktop

Underline darkens on hover; Inline gains a fill. Tab shows the focus ring.

### Tablet

Same as desktop. Keep the 20 px line; add vertical padding in dense tables if the row is shorter than 32 px.

### Mobile

Touch has no hover, so the resting underline must carry the meaning. Make the tap target at least 44 px tall by padding the row, not the text.

## Accessibility

### Meaning

A native anchor with an `href`, announced as a link and named by its text. The arrow is `aria-hidden`. Add `aria-label` only when the text alone is not specific, for example "Open" in a table of payouts. Use `aria-current="page"` when the link points to the current page.

### Disabled

Rare. A disabled link has `aria-disabled="true"`, no `href` and no tab stop. If the destination will never exist, show plain text.

### Keyboard

| Key | What happens |
|---|---|
| Tab | Moves focus to the link and shows the focus ring. Shift and Tab moves back. |
| Enter | Follows the link. |
| Space | Does nothing on a link (the page scrolls). This is the difference from a Button. |

### Colour contrast

Measured on the real styles with the WCAG 2.2 formula against white (`--surface-background-gray-intense`), zinc-50 (`--surface-background-gray-moderate`) and zinc-100 (`--surface-background-gray-subtle`). Targets: 4.5:1 for text, 3:1 for icons, borders and the focus ring.

| Part | Styles | On white | On zinc-50 | On zinc-100 | Target | Result |
|---|---|---|---|---|---|---|
| Underlined text | Surface / Text / Gray / Normal (`--surface-text-gray-normal`) | 17.72:1 | 16.97:1 | 16.12:1 | 4.5:1 | Pass |
| Inline text at rest | Surface / Text / Gray / Subtle (`--surface-text-gray-subtle`) | 7.72:1 | 7.40:1 | 7.02:1 | 4.5:1 | Pass |
| Inline text on hover | Normal text on the hover fill (`--surface-background-gray-subtle`) | n/a | n/a | 16.12:1 | 4.5:1 | Pass |
| Underline at rest | Interactive / Border / Gray / Underline (`--interactive-border-gray-underline`, zinc-450) | 3.42:1 | 3.28:1 | 3.11:1 | 3:1 | Pass. The underline is the only non-colour cue, so it gets its own token that meets 3:1 |
| Underline on hover | Surface / Text / Gray / Normal | 17.72:1 | 16.97:1 | 16.12:1 | 3:1 | Pass |
| Focus ring | Focus ring / Neutral (`--focus-ring-neutral`) | 3.42:1 | 3.28:1 | 3.11:1 | 3:1 | Pass |
| Disabled text | Interactive / Text / Gray / Disabled (`--interactive-text-gray-disabled`) | 2.62:1 | 2.51:1 | 2.39:1 | exempt | Disabled controls are exempt |
| Disabled underline | Interactive / Border / Gray / Disabled | 1.27:1 | 1.22:1 | 1.15:1 | exempt | Exempt |

Link text is near-black, not blue, so colour does not tell links from text. The underline is the only non-colour cue (WCAG 1.4.1 asks for one), so it uses a dedicated underline token at 3.4:1.

Target size: Underlined is a 20 px line and Inline is 24 px with padding. Both meet WCAG 2.2 Target Size (Minimum), 24 × 24, for Inline and the inline-text exception for Underlined.

## Design reasoning

Context is finance operations: reading a payout, jumping to its journal, checking a source. People move between records all day, so links must be findable, calm in a table of hundreds, and honest about where they go.

### Per variant

| Variant | Reasoning |
|---|---|
| Underlined | For anything inside text or a table. The underline is the signifier and colour alone is not enough (NN/g, Beyond blue links). The app keeps links near-black, so the line does all the work and a column of links stays calm. |
| Inline | For a short action at the end of a card header. It trades the underline for a hover fill so it stays quiet beside the title. One or two words. |

### Per part

| Part | Reasoning |
|---|---|
| Label | 13 px in the normal text colour, so the link reads as part of the sentence. The words name the destination, so the link makes sense when a screen reader lists links. |
| Underline | A soft grey line at rest and a dark one on hover. It makes the link findable without shouting and confirms itself when the pointer arrives. |
| Arrow | Optional. It says "this goes to another page", which matters in a finance flow where leaving a record is a decision. |

### Per state

| State | Reasoning |
|---|---|
| Default | Calm. The text colour is the same as body text so a table of links does not look like a table of buttons. |
| Hover | The underline darkens, so the link confirms itself the moment the pointer arrives. Inline gains a fill because it has no line to darken. |
| Focus | The standard ring at 3:1 shows keyboard users where they are. Enter is the only activation key. |
| Disabled | Rare. Use when the destination exists but is not reachable yet. Otherwise show plain text. |

### Link or Button

A link navigates and a Button acts. Opening a payout is navigation. Posting a journal changes the books, so it is a Button, never a link styled to look quiet. A link that runs an action breaks two expectations: it can be opened in a new tab, and it answers to Enter only where a button also answers to Space. Swapping them makes keyboard and screen reader users guess.

### Visited, and leaving the app

There is no visited colour. Users return to the same records all day, and a visited tint would make half of a table look disabled. There is no external-link icon in the component; open external destinations in a new tab and say so in the text.

### Open decisions

- The resting underline uses `--interactive-border-gray-underline` (zinc-450, 3.4:1 on white).
- `jd-link-btn` in the app (for example "Classify line", "Open journal", "Post payout journal") is a `<button>` styled as a link with an arrow. Where it navigates (Open payout, Open journal, Fix journal) it should be a Link; where it acts (Classify line, Post payout journal) it should be a Button.
- `.jd-card-link` "See all" is a `<span role="button">`; "3 of 5 done" uses the same class but is plain text with pointer events off. Neither is a real Link.
- No external-link icon, no Pressed state.

# Component documentation page — the template

Every component in the Paper file is documented the same way. **Button** on the "Inputs & Actions" page is the reference: copy its frames (`get_jsx` on its boards) instead of rebuilding from this description.

Approved by the user on 2026-12-16. Based on the Weft Paper file (`01M7JSCA6JDCVK65JJTDK94VEM`, read-only) but cut down to 3 boards so the canvas stays light and cheap for agents to read.

## Where it goes

Two component pages (one row per component, stacked top to bottom, 160px between rows):

| Page | Components |
|---|---|
| **Inputs & Actions** | Button, IconButton, Link, SegmentedControl, SearchInput, Checkbox, PromptBox |
| **Display & Navigation** | Tabs, Breadcrumb, SideNav · Menu, Popover, Tooltip · Badge, Spinner, ProgressRing, EmptyState · Card, Table, Avatar, Divider |

Chip (filter chip, `.fchip`) — not built in Paper yet.

App-specific patterns (rows, DayBlock, CalendarDay, report cards …) are not on these pages.

## One row = 3 artboards, left to right

Each 1440 wide, 80px gaps (x = 0, 1520, 3040), height fit-content.

1. **`_Introduction`**
   - Eyebrow "<Component> component", title "Introduction".
   - Overview paragraph (what it is for, variants, sizes) + "Few points to remember" bullets.
   - **Anatomy, horizontal**: left half = the component instance with numbered callouts, centred; right half (≈620 wide) = legend rows `number · part name · reasoning` (one or two sentences on why the part looks/sits that way).
   - Callouts: numbers in a clean row (or one number at the side for the container); each leader is a straight 1px line ending in a 6×6px dot centred exactly **on** the part's edge, never crossing text. Colour `--feedback-text-notice-intense`. Measure positions from the real instance, don't guess.
2. **Main sheet** (named after the component, e.g. `Button`)
   - Header: eyebrow "<Group> · <Component>", title, one-paragraph subtitle.
   - **Variant × size matrix** of real instances + a **Reasoning** column per variant row.
   - **States table**: State · Preview (real instances) · Trigger · Styles (plain style names, e.g. "Interactive / Background / Primary / Highlighted") · Notes · **Reasoning**.
   - **Examples** stage (realistic uses from the app).
   - **Reasoning** section: 3 bordered blocks — "Choosing the variant", "Placement of …" (parts/text), "Feedback".
3. **`_Agent Spec`** — real code is allowed here
   - Props (real prop names, TS types, defaults), States (exact CSS token names and shadow strings per state × variant), Sizes, Behaviour, Keyboard, ARIA (`role`, `aria-*`), Do / Don't, **Usage** (code panel with 2–3 JSX examples).
   - Every section copies the **Button `_Agent Spec` board's structure exactly**: heading with the dark 8px square marker, a one-line subtitle, then a bordered table. Do / Don't is a two-column table (Type · Rule) with one row per rule, "Do" in green and "Don’t" in red — never plain "Do: …" text lines.
   - Paper turns typed `var(--x)` in text into a token reference; split it as `var` + `(--x)` spans so it shows literally.

## Frame (copy from Button)

- Top bar 56px: "✕ Weft DSL / Component" (main sheet) or "/ Documentation" (the other two) on the left, "Blade AI" on the right. Keep this text — same product, the design system is being revamped.
- `Doc / Content` column 1280 wide with `Grid / frame L/R` lines; `Grid / Rule` lines between sections. **No `Grid / Corner` squares.**
- `Doc / Header`: small lime-square eyebrow, 48px light title, subtitle. Sections: `■ Section` heading + one description line, then content (tables have a grey header row and hairline borders).
- Keep Weft layer names: Doc / Top bar, Doc / Content, Doc / Header, Grid / Rule, Section / …, Table / …, Row / ….

## Writing rules

- **Font**: Inter (`--font-sans`, the dashboard font) for all prose; Geist Mono (`--font-mono`) only for numbers and code.
- **Colours**: Tier 2 tokens only via `var(--…)`. No hex, no primitives. Description text `--surface-text-gray-caption`.
- **Code**: only on `_Agent Spec`. Introduction and main sheet use plain design words.
- **Reasoning**: confident statements of design intent — why this variant, this placement, this feedback. Never questions, Q&A, "interview" or "I". Short (2–4 sentences). Ground it in this app (finance ops: posting journals, payouts, exports — actions with consequences) and in known principles (NN/g signifiers / flat 2.0, Fitts's law, Hick's law, visual hierarchy, WCAG 2.2 contrast). Written so other designers understand the thinking.
- **Previews**: always real instances of the Paper component, never hand-drawn.
- **Shadows**: the approved elevation system (`--elevation-low / -mid-raised / -high`; see memory/elevation decision and Button's States table).

## Not on the canvas → doc site

Props & Tokens, Variations, Usage guidelines, Content guidelines, Platforms, Accessibility (incl. measured contrast table), and a copy of the Design reasoning go to **`docs/site/components/<component>.md`** (see `docs/site/components/button.md` for the format: tables, Do/Don't lines, plain names with code names alongside).

## Build order per component

1. Read Button's three boards (`get_jsx`) and the component's code (`get_jsx_component`).
2. Build the 3 boards in a new row on the right page; screenshot each at 0.5 and the anatomy at 2.
3. Write `docs/site/components/<component>.md`.
4. Report: boards created, contrast results, token gaps, anything needing a decision.

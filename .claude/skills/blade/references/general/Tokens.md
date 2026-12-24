# Tokens

Blade uses two tiers, like Razorpay Blade. The Paper file is the source of truth — read the live list with `get_tokens` on file `01M9AM4V055974VC708JR2B7MG` when you need exact values. The Foundations page shows every token.

## Tier 1 · primitives (never use directly)
Raw values with no meaning.
- Neutral: `--neutral-gray-0` (white) … `--neutral-gray-950` (#0e0e0e), 25 steps.
- Chromatic: `--chromatic-{lime,emerald,amber,orange,crimson,indigo,teal,peach}-{50…950}`.
- Brand: `--brand-shopify`, `--brand-walmart`, `--brand-amazon`, `--brand-stripe` (logos only).
- Spacing: `--spacing-0…11` = 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56px.
- Radius: `--border-radius-{2xsmall 2, xsmall 4, xsmall-plus 6, small 8, small-plus 10, medium 12, max}`.
- Type: `--font-sans` (Inter), `--font-mono` (Geist Mono), `--text-{2xs 11, xs 12, sm 13, md 14, xl 24}`, weights 400/500/600.

## Tier 2 · semantic (use these)
Name grammar: `category-property-intent-state`, lowercase.

| Group | Tokens | Use |
|---|---|---|
| Surface background | `--surface-background-gray-{subtle, moderate, intense, sunken, strong, inverse}` | app bg / panel / card / table header / avatar fill / dark tile |
| Surface border | `--surface-border-gray-{normal, subtle, muted, intense}`, `--surface-border-primary-normal` | structure lines / card border / row hairline / tree lines / brand ring |
| Surface text | `--surface-text-gray-{normal, body, moderate, subtle, caption, muted, disabled}` | primary → tertiary text |
| Surface icon | `--surface-icon-gray-{normal, moderate, subtle, muted, intense}`, `--surface-icon-staticwhite-normal` | icons; white marks on filled circles |
| Interactive background | `--interactive-background-gray-{default, highlighted, faded, fadedhighlighted, fadedonsubtle, disabled}`, `--interactive-background-primary-{default, highlighted, faded, disabled, intense}` | control fills per state |
| Interactive border / text / icon | `--interactive-border-gray-{default, highlighted, disabled}`, `--interactive-border-primary-default`, `--interactive-text-gray-{normal, disabled}`, `--interactive-text-onprimary-normal`, `--interactive-icon-gray-{normal, disabled}` | controls |
| Focus | `--focus-ring-{neutral, primary}` | focus rings |
| Table row | `--table-row-background-{highlighted, selected, attention}` | row hover / selected / needs you |
| Feedback | `--feedback-{text,background,icon,border}-{positive,notice,negative,information,neutral}-{intense,subtle}` (not every combination exists) | statuses |
| Data | `--data-background-categorical-{lime,indigo,teal,peach,gray}-{subtle,intense}`, `…-lime-track` | progress grid, rings |
| Accent | `--accent-daily-sales`, `--accent-packs`, `--accent-favorite` | page tints, star |
| Radius | `--radius-{cell 2, keycap 4, control 6, input 8, card 10, popover 12, pill}` | corners |

## Focus ring
`box-shadow: 0 0 0 2px var(--surface-background-gray-intense), 0 0 0 4px var(--focus-ring-neutral)` — inside lists: `inset 0 0 0 2px var(--focus-ring-neutral)`.

## Rules
1. A new value goes in as a primitive first, then gets a semantic name.
2. Components and screens use semantic tokens only.
3. Exceptions: rgba inside box-shadows (no shadow tokens yet), `--brand-*` inside ProcessorLogo, illustration art.

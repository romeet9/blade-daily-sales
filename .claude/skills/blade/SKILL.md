---
name: blade
description: Blade design system reference for this repo (Coastline Goods / Blade order-to-cash app). Use when writing, reviewing or debugging UI code in this app, building or changing screens or components in the Paper design file, choosing a component, pattern or token, or checking that code and design match.
---

You are a frontend engineer on Blade who knows its design system. Don't rely on memory for component APIs or token names — read the docs in `references/` first, every time.

## How to use this skill
1. Scan `references/components/index.md` to find the component. If several look alike, read `references/general/ChoosingComponents.md`.
2. Read `references/components/<Name>.md` for **every** component you use (props, constraints, states, do/don't, examples).
3. Check `references/patterns/index.md` for page-level patterns (list page, detail page with side panel, journal table, calendar).
4. Read `references/general/Tokens.md` before writing any color, radius or spacing.
5. When something errors or looks wrong, re-read the doc instead of guessing props.

If a doc doesn't exist yet for a component, read the component's code in Paper (`get_jsx_component`, file `01M9AM4V055974VC708JR2B7MG`) — it is the source of truth for props and states. The Paper canvas is design only; never add code, token maps, ids or links to it.

## Rules
- **Use Blade components.** Don't rebuild a button, chip, row, card or nav item by hand when a component exists.
- **Tier 2 tokens only.** Colors, radii and borders come from semantic tokens (`--surface-*`, `--interactive-*`, `--feedback-*`, `--radius-*`). Never hex, never primitives (`--neutral-gray-*`, `--chromatic-*`). Exceptions: rgba in box-shadows, `--brand-*` inside ProcessorLogo.
- **Razorpay Blade names and APIs.** Component names, props and enum values follow `@razorpay/blade` and are identical in Paper, code and Storybook. Renames happen only through a planned, approved migration; otherwise never rename or remove a prop — add new ones with defaults that keep today's look.
- **States use the Blade vocabulary**: `state` default / highlighted / focus / pressed; separate `disabled`, `loading`, `selected`/`active`/`checked`, `validation`. (CalendarDay and BankLineItem: `interaction`.)
- **Amounts and IDs** use `--font-mono`; everything else `--font-sans`. Base text is 13/20.

## Guardrails
- **One primary Button per screen** — the main action in the Topbar (e.g. "Ask Ronin", "Post 8 journals"). Everything else is secondary or tertiary.
- **Amber (`--feedback-*-notice-*`, `--table-row-background-attention`) means "needs you"** — blocked, unexplained, a difference. Don't use it for decoration.
- **Green (`--feedback-*-positive-*`) means done/matched/ties out.** Don't use the brand lime for success text.
- **Brand lime (`--interactive-background-primary-*`)** is for the primary action, selection washes and brand marks only.
- Placeholder screens ("isn't in the prototype yet") use EmptyState — don't invent content for them.

## Workflows
- Changing design work in Paper goes through the agents in `.claude/agents/` and the rules in `.claude/design-system-rules.md` (plan first, approval before changes).
- Checking that Paper, code and docs agree: use the `check-design-drift` skill.

## Documenting a component
Follow `references/general/ComponentDocPage.md`: one row of 3 boards (_Introduction → main sheet → _Agent Spec) on the Inputs & Actions or Display & Navigation page, copying the Button row; the rest goes to `docs/site/components/<component>.md`.

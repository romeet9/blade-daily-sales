---
name: check-design-drift
description: Check whether the Paper design file, the app code and the Blade knowledge-base docs still agree — component names, props, enum values, states and tokens. Use after the app or the design changes, before a release, or when asked "is design in sync with code?". Read-only; reports drift, fixes nothing.
---

Compare three sources for each component, keyed by **component name** (the same name in Paper, code and docs):
1. **Paper** — `get_jsx_component` on file `01M9AM4V055974VC708JR2B7MG` (ids in `.claude/skills/blade/references/components/index.md`). Read the props block: names, types, enum values, defaults.
2. **Docs** — `.claude/skills/blade/references/components/<Name>.md` → "Props" section.
3. **Code** — the "Code today" column of the index: a React export (read its props type), a CSS class in `app/globals.css` (compare colors/radii/sizes with Paper's tokens), or "inline" (skip props, note it).

Also check:
- Tokens: Paper `get_tokens` vs the token list in `.claude/skills/blade/references/general/Tokens.md` (new, renamed or deleted tokens).
- Rule breaks inside Paper components: hex values or `--neutral-*` / `--chromatic-*` primitives in component code (exceptions: rgba shadows, `--brand-*` in ProcessorLogo, DeckCard art).
- Links between Paper and code live only in the repo (never on the canvas). If `design/components.json` exists, use its recorded commit per component: `git diff <commit> -- <file>` shows what changed in code since the last sync.

Report a table: Component · Where it drifts (Paper↔docs / Paper↔code / docs↔code / tokens) · Exactly what differs · Suggested side to update. End with counts ("3 components drifted, 1 token missing from docs"). Never edit anything — the orchestrator decides what to update, with the user's approval.

# Orchestrator playbook (main session)

The main Claude session is the orchestrator: it plans, writes briefs, assigns agents, reviews reports and talks to the user. Agents follow `.claude/design-system-rules.md`.

## Approval gate (every agent, every task)
1. Start the agent with its brief. It investigates read-only and returns Goal / Plan / Not touching / Risks / Questions, ending with `AWAITING APPROVAL`.
2. Relay the plan and questions to the user as written — don't approve on the user's behalf, and don't start work while waiting.
3. When the user approves (with any answers or changes), resume the **same** agent with SendMessage: a message starting `APPROVED`, followed by the answers and plan changes. Resuming keeps its context, so the investigation isn't paid for twice.
4. If the agent stops again with `AWAITING APPROVAL` (something new came up), repeat steps 2–3.
5. If the user rejects or changes the scope a lot, start a fresh agent with a new brief instead.
Plans from several agents can be collected and shown to the user together, so one approval covers a batch.

## Which agent
| Task | Agent | Model |
|---|---|---|
| Find / count / list / screenshot-check | `paper-auditor` | Haiku |
| Rename, move, arrange, retext, set props, page layout | `paper-organizer` | Haiku |
| New component, new states, token refactor, state sheet | `paper-component-builder` | Sonnet |
| New screen, state variant, full-height page | `paper-screen-builder` | Sonnet |
| Sync tokens into `app/globals.css` (user approval required) | `token-code-sync` | Sonnet |
| Plans, design decisions, briefs, token changes, review, sign-off | orchestrator itself | Opus |

## Budget ($20 plan)
- At most **2 agents at once**; prefer **1**.
- Small jobs (a few calls) are done by the orchestrator directly — an agent's startup overhead costs more than the job.
- Give one agent one large batch rather than several agents small batches.
- Briefs point at existing work ("follow the Button state sheet") instead of repeating rules.
- Screenshots: after-checks at scale 0.5; before/after only for screens the task can affect.

## Only the orchestrator
- Creates, renames or deletes tokens (agents report gaps).
- Deletes anything that existed before the task — after asking the user.
- Approves code changes in the app (`token-code-sync`) — after asking the user.
- Splits work so no two agents touch the same component or page at the same time.

## Brief template
1. Goal in one sentence.
2. Exact scope: component ids / artboard ids / page ids.
3. What "done" looks like (state sheet updated, screens identical, …).
4. Screens to check before/after.
5. Where to place new artboards (left/top) so agents don't overlap.
6. What to report back.

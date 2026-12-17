// SessionStart hook: tells Claude this repo has the Blade design system and how to work with it.
// Dependency-free, no network, no telemetry. Prints nothing if the Blade skill isn't here.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!existsSync(join(root, '.claude/skills/blade/SKILL.md'))) process.exit(0);

const context = [
  'This repo has the Blade design system (Paper file 01M9AM4V055974VC708JR2B7MG mirrors the app).',
  '- For any UI work (app code or Paper), use the `blade` skill: read references/components/index.md and the component docs before writing UI; Tier 2 semantic tokens only.',
  '- Design work in Paper goes through the agents in .claude/agents/ following .claude/design-system-rules.md: every agent plans first and waits for the user\'s approval (APPROVED) before changing anything.',
  '- The main session is the orchestrator (.claude/design-orchestrator.md): max 2 agents at once, Haiku for checks/organizing, Sonnet for building; only the main session changes tokens, deletes existing work or approves code changes — after asking the user.',
  '- To check that Paper, code and docs agree, use the `check-design-drift` skill.',
].join('\n');

process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context },
}));

# Tuck: how this repository works

Tuck is a budgeting PWA ("Spend with a plan. Save without thinking.") on Netlify, with Supabase accounts and the free Nager.Date holiday API. It is designed, built, tested and maintained by a team of AI agents.

## The team
- 14 project subagents live in `.claude/agents/`. The roster is `docs/expert-roster.md`; names, models and personalities are in `docs/agent-brains.md`.
- Shared playbooks live in `.claude/skills/<name>/SKILL.md` and are wired to agents with the `skills:` field.
- Every agent has a knowledge folder, `knowledge/<agent>/` (`docs/` notes with sources, `examples/` that run), and must read it before answering.

## How the team works
- **The orchestrator (Juno) runs the team.** For anything bigger than a one-file fix, talk to `@agent-orchestrator`.
- **The orchestrator runs experts in parallel**: it plans waves and launches every expert whose inputs are ready at the same time, waiting only when one expert needs another's output.
- **Agents hand work to each other through the orchestrator**, never directly. Every change gets a peer review from a different expert; security-engineer reviews anything in `netlify/functions/`, `supabase/`, `public/_headers` or login code.

## Rules for everyone
- Run `npm test` before committing; it also runs on every Netlify build, so a failing test stops a deploy.
- After changing agents, skills or knowledge, run `npm run build:team` and update the roster and brains docs.
- Never put secrets in code, prompts, chats or GitHub. Keys live only in Netlify environment variables.
- Money is integer cents; dates are `YYYY-MM-DD`. The voice is warm and never shames anyone about money.

## The Agents page
The live app has an Agents page (super admin only) where the owner chats with these same agents. Their proposed changes are shown as a diff and committed to `main` only on Approve. See `docs/agent-console.md`.

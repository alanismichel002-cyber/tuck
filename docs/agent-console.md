# Agent Console (the Agents page)

## What it does
Lists every agent from `.claude/agents` (name, model, personality, skills, knowledge files), lets the super admin chat with any of them, and when an agent proposes a change, shows the diff. Approve commits it to GitHub; Netlify redeploys.

## How a chat turn works
1. `POST /api/agent-chat` with the Supabase access token, the agent's slug and the conversation.
2. The function checks the token and the `super_admin` role, the kill switch and the daily limit.
3. System prompt = the agent file + its skills + its knowledge folder (bundled at build time).
4. Model from the agent's `model:` line: opus → `claude-opus-5-5`, sonnet → `claude-sonnet-5-5`, haiku → `claude-haiku-5-5`. Effort: medium (low for Haiku). Opus and Sonnet agents use server-side refusal fallbacks.
5. Tools: `list_files`, `read_file` (GitHub, main branch) and `propose_changes` (find-and-replace edits or new files). The function applies the edits itself and returns before/after for the diff. **Nothing is committed during chat.**

## Approve
`POST /api/agent-approve` re-checks the role, the allow-list and the size limits, confirms each file's blob sha has not changed since the proposal, then makes one atomic commit (blobs → tree → commit → move `heads/main`).

## Security rules (security-engineer)
- Keys only in Netlify: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN` (fine-grained, this repo only, Contents read and write, 90 days).
- Agents may change only `public/`, `docs/`, `knowledge/`, `tests/`, `.claude/agents/`, `.claude/skills/`. Blocked: `public/_headers`, `public/config.js`, functions, SQL, `netlify.toml`, package files, `..`, absolute paths, `.env*`.
- Chat text is rendered with `textContent`, never as HTML.
- Kill switches: `AGENTS_ENABLED=false`; delete `GITHUB_TOKEN` to stop commits.

## Netlify limits that shaped it
Synchronous functions stop after 60 seconds; background functions (15 minutes) are not on legacy Free plans ([docs](https://docs.netlify.com/build/functions/configuration/)). So each turn is short and edit-based, with a 48-second budget.

---
name: agent-console
description: How Tuck's in-app Agents page works end to end - listing agents, chatting through the Claude API, proposing edits, showing a diff and committing to GitHub on Approve. Use for any Agents page change.
---

# Agent Console

Functions (all `POST`/`GET` with `Authorization: Bearer <supabase access token>`, super_admin only):

| Function | Path | Does |
| --- | --- | --- |
| `agents.mjs` | `/api/agents` | Lists agents: slug, name, model, personality, skills, knowledge files |
| `agent-chat.mjs` | `/api/agent-chat` | One chat turn with one agent through the Claude API |
| `agent-approve.mjs` | `/api/agent-approve` | Commits an approved proposal to GitHub in one atomic commit |

Chat turn:
1. System prompt = the agent file + its skills + its knowledge folder (from `_generated/team.json`).
2. Model from the agent's `model:` line: opus -> `claude-opus-5-5`, sonnet -> `claude-sonnet-5-5`, haiku -> `claude-haiku-5-5`.
3. Tools: `list_files`, `read_file` (read the repo on GitHub), `propose_changes` (find-and-replace edits or new files with a summary).
4. The function applies the edits to the current file, checks the allow-list, and returns `{ reply, proposal: { summary, files: [{ path, before, after, sha }] } }`. Nothing is committed.
5. Stop before ~50 seconds: at most 6 model rounds.

Approve: the browser sends the proposal back; the function re-checks role, allow-list, size and each file's blob sha, then creates blobs -> tree -> commit -> moves `heads/<branch>`. Netlify redeploys from the commit.

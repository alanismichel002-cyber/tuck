---
name: secure-by-design
description: Tuck's security rules in order of importance - secrets, roles, the agent path allow-list, rate limits and kill switches. Use when reviewing any server, auth or data change.
---

# Secure by design (in order of importance)

1. **No secrets in the browser or the repo.** Anthropic and GitHub keys exist only as Netlify secret variables. The browser gets only the Supabase URL and publishable key.
2. **Only the super admin can use agents.** Every function verifies the Supabase access token (`GET /auth/v1/user`) and reads `profiles.role` with that token; anything but `super_admin` gets 403.
3. **Nobody can promote themselves.** Column privileges plus the `protect_profile_role` trigger; promotion happens only in the Supabase SQL editor.
4. **Agents can only touch allowed files.** `netlify/functions/lib/policy.mjs` allows `public/`, `docs/`, `knowledge/`, `tests/`, `.claude/agents/`, `.claude/skills/` and blocks `public/_headers`, functions, SQL, `netlify.toml`, `package*.json`, and any `..` or absolute path.
5. **Approve is explicit and re-checked.** Nothing is committed during chat. Approve re-checks role, allow-list, size limits and that each file's blob sha is unchanged.
6. **Least privilege tokens.** GitHub fine-grained token, one repository, Contents read and write, 90-day expiry. Anthropic key in its own workspace with a low monthly spend limit.
7. **Rate limits.** `AGENT_DAILY_LIMIT` chat messages per day (default 40), message length cap, history cap.
8. **Kill switches.** `AGENTS_ENABLED=false` stops all agent calls; delete `GITHUB_TOKEN` to stop commits; rotate keys if anything leaks.
9. **Treat model output as untrusted.** Validate tool inputs, never `eval`, render chat as text (no `innerHTML`).

# Architecture

```
Browser (public/*.html, js/, sw.js)
  ├─ GET date.nager.at/api/v3/PublicHolidays/{year}/US   holidays (cached in localStorage + service worker)
  ├─ supabase-js → <project>.supabase.co                  login, profiles, budgets (row level security)
  └─ /api/agents, /api/agent-chat, /api/agent-approve     Bearer <Supabase access token>
         Netlify Functions (netlify/functions/*.mjs)
           ├─ GET  <project>.supabase.co/auth/v1/user     who is calling?
           ├─ GET  /rest/v1/profiles?select=role          super_admin?
           ├─ POST api.anthropic.com/v1/messages          the agent's turn (its own model)
           └─ GET/POST/PATCH api.github.com/repos/...     read files; one atomic commit on Approve
GitHub main ──push──▶ Netlify build (bundle team + run tests) ──▶ redeploy
```

## Files
| Path | Purpose |
| --- | --- |
| `public/` | Static site: index, plan, login, reset, profile, agents, how-it-works, resources, offline, manifest, sw, icons, `_headers` |
| `public/js/tuck-core.js` | Pure budgeting logic shared by the browser and tests |
| `netlify/functions/agents.mjs`, `agent-chat.mjs`, `agent-approve.mjs` | The Agent Console API |
| `netlify/functions/lib/` | auth, policy (allow-list), proposal (edits/diff), github, chat loop, team, rate limit |
| `scripts/build-team.mjs` | Bundles agents, skills and knowledge into `netlify/functions/_generated/team.json` at build time |
| `supabase/migrations/` | profiles, roles, budgets, row level security |
| `tests/` | node:test unit and function tests, Playwright browser check, SQL checks |

## Biggest risks and how they are reduced
1. **Someone spends our API credits or changes the code.** Super-admin only, checked on the server on every request; daily message limit; `AGENTS_ENABLED` kill switch; low spend limit on the Anthropic workspace.
2. **An approved change breaks the site.** Path allow-list, diff review before Approve, stale-file check, and the Netlify build runs every test: a failing test stops the deploy and the old site stays live.
3. **Netlify's 60-second function limit.** Agents propose small find-and-replace edits instead of whole files, the loop has at most 6 rounds and a 48-second budget, and it stops with a clear message if time runs out.

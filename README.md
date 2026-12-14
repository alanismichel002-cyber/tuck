# Tuck

**Spend with a plan. Save without thinking.** Tuck is a budgeting web app you can install on your phone. Enter your balance, paycheck and bills, and Tuck shows one number: **what you can safely spend today**. Paydays that land on a weekend or a US bank holiday are moved to the day the money really arrives, using the free [Nager.Date](https://date.nager.at) API.

Tuck is built and maintained by a team of **14 AI agents** (Claude Code subagents) with their own skills, knowledge folders and brains, led by an orchestrator. The live app has an **Agents page** where the owner keeps talking to the team: an agent proposes a change, the owner reviews the diff and clicks **Approve**, and the change is committed to GitHub and redeployed by Netlify.

- Live site: https://calm-kleicha-8f3c80.netlify.app
- Built by following [Build Any App With Your Own AI Agent Team](https://claude.ai/artifact/LfL5jrYCVci8WDbLwCWhWX)

## What's in the repo
| Path | What it is |
| --- | --- |
| `public/` | The site: Home, **Plan** (Safe to spend, Payday split, Bill Radar, Nests), Log in (email, Google, forgot password), Profile, **Agents**, How it works, Resources, Offline; PWA manifest, service worker, icons, security headers |
| `netlify/functions/` | `agents`, `agent-chat`, `agent-approve`: the Agent Console API (Claude API + GitHub) |
| `supabase/migrations/` | `profiles` (with `role`), `budgets`, row level security |
| `supabase/manual/promote-super-admin.sql` | Makes you the super admin |
| `.claude/agents/`, `.claude/skills/`, `knowledge/` | The agent team, shared skills and each agent's knowledge |
| `docs/` | Research, roster, brains, decisions, architecture, testing |
| `tests/` | Unit, function, browser (Playwright) and SQL checks |

## Deploy (one time)

### 1. Supabase
1. **SQL Editor:** run `supabase/migrations/20261103000000_profiles.sql`, then `supabase/migrations/20261214000000_roles_and_budgets.sql`. Both are safe to run again.
2. **Authentication > URL Configuration:** Site URL `https://calm-kleicha-8f3c80.netlify.app`; Redirect URLs `https://calm-kleicha-8f3c80.netlify.app/**` and `http://localhost:8888/**`.
3. **Authentication > Sign In / Providers > Google:** turn it on and paste the Google Client ID and secret (see below). Copy the Callback URL shown there.

**Google Cloud** (for Continue with Google): Google Auth Platform > Get started (External) > Clients > Create client > Web application. JavaScript origins: your Netlify address and `http://localhost:8888`. Redirect URI: the Supabase Callback URL (`https://fvyvsrvaaoaxrbutlubw.supabase.co/auth/v1/callback`). In Audience > Test users, add your Gmail. The client secret goes only into Supabase.

### 2. Netlify
1. **Import from Git > GitHub > this repo.** `netlify.toml` fills in everything: build `npm run build` (bundles the team and runs the tests), publish `public`, functions `netlify/functions`.
2. **Project configuration > Environment variables:**

| Variable | Value | Secret? |
| --- | --- | --- |
| `SUPABASE_URL` | `https://fvyvsrvaaoaxrbutlubw.supabase.co` | no |
| `SUPABASE_PUBLISHABLE_KEY` | the `sb_publishable_...` key (same as `public/config.js`) | no |
| `ANTHROPIC_API_KEY` | console.anthropic.com, in its own workspace with a low monthly spend limit | **yes** |
| `GITHUB_TOKEN` | github.com/settings/personal-access-tokens/new: fine-grained, only this repo, Contents **Read and write**, 90 days | **yes** |
| `GITHUB_REPO` | `alanismichel002-cyber/tuck` | no |
| `GITHUB_BRANCH` | `main` | no |
| `AGENT_DAILY_LIMIT` | `40` (optional) | no |
| `AGENTS_ENABLED` | `true` (set `false` to switch agents off) | no |

3. Tick **Contains secret values** for the two keys, then **Deploys > Trigger deploy** so the functions pick them up.

If your Supabase project is different, also change the Supabase host in `public/_headers` (Content-Security-Policy) and `public/config.js`.

### 3. Make yourself the super admin
Sign in on the live site once, then run `supabase/manual/promote-super-admin.sql` in the SQL Editor (step 1 lists accounts; step 2 promotes yours). Reload the **Agents** page.

## Use it
- **Plan:** fill in the form (or tap *Try sample numbers*) and save. No account needed; log in to keep the plan on every device.
- **Install:** iPhone: Safari > Share > Add to Home Screen. Android: Chrome > Install.
- **Agents:** pick an agent, ask a question or for a change, review the diff, click **Approve and ship to main**. Netlify redeploys in a minute or two.

## Develop and test
```bash
npm install
npm test                 # math, functions (mocked Claude/GitHub/Supabase), knowledge examples
npm run check:browser    # Playwright: phone layout, Plan, login, Agents approve flow, offline
npx netlify-cli dev      # local site + functions on http://localhost:8888
```
In Claude Code, talk to the team with `@agent-orchestrator ...` (start a new session after adding agents).

## Security
Only the super admin can chat with agents or approve changes, and every function checks this on the server. Agents can only change files in `public/`, `docs/`, `knowledge/`, `tests/`, `.claude/agents/` and `.claude/skills/`. Keys live only in Netlify. See `docs/agent-console.md`.

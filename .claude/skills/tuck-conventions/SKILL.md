---
name: tuck-conventions
description: House rules for the Tuck repository - folders, how we commit, the voice we write in, and what "done" means. Use for any change to Tuck.
---

# Tuck conventions

## What Tuck is
A budgeting web app (PWA) for people living paycheck to paycheck. It shows one number, **Safe to spend today**, after setting aside bills and savings. Hosted on Netlify, accounts in Supabase, holiday data from Nager.Date.

## Folders
| Path | What lives there | Owner |
| --- | --- | --- |
| `public/` | Everything the browser downloads (published by Netlify) | UI, UX, PWA |
| `public/js/tuck-core.js` | Pure budgeting math, shared with tests | budget-logic-engineer |
| `netlify/functions/` | Server code: agents list, chat, approve | agent-console-engineer |
| `supabase/migrations/` | Database tables and row level security | supabase-auth-engineer |
| `scripts/build-team.mjs` | Bundles agents, skills and knowledge for the Agents page | agent-console-engineer |
| `.claude/agents/`, `.claude/skills/`, `knowledge/` | The team itself | agent-builder |
| `docs/` | Research, decisions, roster, brains | everyone |
| `tests/` | Unit and browser tests | qa-engineer |

## Commits
- One topic per commit, imperative subject under 72 characters ("Add Bill Radar to the Plan page").
- Run `npm test` before committing. Never commit secrets or `.env`.
- The Agents page commits straight to `main`; Netlify redeploys.

## Voice
Warm, short and judgment-free. Say "Safe to spend today", "Nests", "Bill Radar", "Auto-Tuck". Never shame anyone about money.

## Done means
Tests pass, the phone layout (390 px) works, the page works offline if it is a public page, and docs are updated.

# Testing

| Command | What it checks |
| --- | --- |
| `npm test` | `tests/*.test.*` (budget math with the real 2026 holiday data; function handlers with fake Supabase, GitHub and Claude) and every runnable example in `knowledge/*/examples` |
| `npm run check:browser` | Playwright, 30 checks: home and Plan at 390 px, the Christmas payday move, saving signed out and signed in, Google and forgot-password calls, the Agents page as a normal user (No access) and as super admin (list 14 agents → chat → diff → Approve → commit), and offline mode with the real service worker |
| SQL checks | `tests/sql/supabase-stub.sql`, both migrations, then `tests/sql/rls-check.sql` on Postgres 16: every `PASS` line prints and only the three expected errors appear |

`npm test` runs on every Netlify build, so a failing test stops a deploy.

## Release checklist
- [ ] `npm test` passes
- [ ] `npm run check:browser` passes and screenshots in `tests/screenshots/` look right
- [ ] Plan works in airplane mode on a phone
- [ ] Log in with email, with Google, and reset a password on the live site
- [ ] Agents page shows No access for a normal account
- [ ] One small change made and approved from the Agents page, and the redeploy shows it

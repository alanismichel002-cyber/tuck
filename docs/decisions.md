# Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-11-03 | Accounts and profiles in Supabase; Google sign-in through Supabase OAuth | The site was already on Supabase email login; no server of our own |
| 2026-12-14 | App idea: Payday Plan with holiday-aware paydays, using Nager.Date | Free, keyless API; solves a real problem (deposits on weekends and holidays) |
| 2026-12-14 | Stay a PWA; no Capacitor wrapper | No native-only feature is needed (see pwa.md) |
| 2026-12-14 | Plan works without an account (saved on the device); logged-in users save to `budgets` | Visitors and classmates can use it without signing up |
| 2026-12-14 | Bank holiday = `global && types includes "Bank"` | Matches the 11 Federal Reserve holidays in the 2026 data |
| 2026-12-14 | Approve commits straight to `main` | Matches the guide; protected by diff review, allow-list and tests in the build |
| 2026-12-14 | Stay on Netlify Free: synchronous functions, 48 s turn budget, edit-based proposals | Background functions are not on legacy Free plans |
| 2026-12-14 | GitHub fine-grained token, this repo only, Contents read and write | Least privilege |
| 2026-12-14 | Netlify build runs `npm test` | A bad agent change cannot reach the live site |
| 2026-12-14 | Bank accounts are not connected in the beta; the landing page copy says so | Honest copy; no bank-data partner yet |

## Open questions for the owner
1. **Saturday holidays** (from Dottie): Nager lists July 4, 2026 (a Saturday) as a Friday July 3 bank holiday, but the Federal Reserve stays open that Friday. Keep following Nager (recommended), or ignore Friday-observed holidays?
2. **Daily agent limit:** default 40 messages a day. Raise or lower `AGENT_DAILY_LIMIT` in Netlify.
3. **Branch protection:** commit straight to `main` (current), or set `GITHUB_BRANCH=staging` and merge by hand?

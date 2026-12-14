# Request flows

```
Browser (public/*.html, sw.js)
  |-- GET date.nager.at/api/v3/PublicHolidays/{y}/US      (holidays, cached)
  |-- supabase-js -> <project>.supabase.co                 (login, profiles, budgets; RLS)
  |-- GET/POST /api/agents, /api/agent-chat, /api/agent-approve  (Bearer supabase token)
          Netlify Function
            |-- GET  <project>.supabase.co/auth/v1/user     (who is this?)
            |-- GET  /rest/v1/profiles?select=role           (super_admin?)
            |-- POST api.anthropic.com/v1/messages           (agent turn)
            |-- GET/POST api.github.com/repos/...            (read files, commit)
GitHub main -> Netlify build -> redeploy
```
Three biggest risks: (1) spending API credits -> super_admin only, daily limit, kill switch; (2) a bad commit breaks the site -> allow-list, diff review, Approve; (3) the 60 s limit -> short turns, edit-based proposals.

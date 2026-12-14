# Expert roster

Tuck is a PWA on Netlify: a static front end, three Netlify Functions for the Claude and GitHub calls, Supabase for accounts and saved plans, and no other servers. These are the experts needed to design, build, test and deploy it and to run its Agent Console.

Required for every app: orchestrator, meta agent (agent-builder), architect, security, QA, deploy (netlify-engineer) and the two designers, Sable (UI) and Wren (UX). Added for Tuck: holiday-api-integrator (the API), budget-logic-engineer (the money math), pwa-mobile-engineer, agent-console-engineer, supabase-auth-engineer, and copy-editor (small, cheap wording fixes).

| Agent | Name | Job | Skills |
| --- | --- | --- | --- |
| `orchestrator` | Juno | Lead of the Tuck team. Use for any multi-step request: it plans work in waves, runs independent experts in parallel and routes hand-offs. | `tuck-conventions`, `team-handoffs` |
| `agent-builder` | Mason | Meta agent that creates and improves the other agents, their skills and their knowledge folders. Use when adding or fixing an agent. | `tuck-conventions`, `agent-authoring` |
| `software-architect` | Theo | Owns how Tuck fits together: static pages, Netlify Functions, Supabase, Nager.Date, the Claude API and GitHub. Use for design questions, file layout and risk reviews. | `tuck-conventions`, `netlify-platform`, `secure-by-design`, `team-handoffs` |
| `holiday-api-integrator` | Dottie | Expert on the free Nager.Date public holiday API and how bank holidays move paydays. Use for anything about holidays, business days or the /PublicHolidays endpoint. | `tuck-conventions`, `nager-date-holidays`, `budget-math` |
| `budget-logic-engineer` | Penny | Owns the Payday Plan math in public/js/tuck-core.js: Safe-to-Spend, the paycheck split, Bill Radar and Nests. Use for any money calculation. | `tuck-conventions`, `budget-math`, `testing` |
| `pwa-mobile-engineer` | Milo | Makes Tuck installable on iPhone and Android and keeps it working offline: manifest, service worker, icons and the offline page. | `tuck-conventions`, `pwa-offline`, `netlify-platform`, `design-system` |
| `security-engineer` | Ines | Reviews anything touching secrets, login, roles, row level security, the Agents page or GitHub commits. Must approve every change to netlify/functions/ and supabase/. | `tuck-conventions`, `secure-by-design`, `supabase-auth`, `agent-console` |
| `agent-console-engineer` | Ada | Builds the in-app Agents page and its Netlify Functions: list agents, chat with an agent through the Claude API, show a diff, and commit to GitHub on Approve. | `tuck-conventions`, `agent-console`, `secure-by-design`, `netlify-platform`, `supabase-auth` |
| `supabase-auth-engineer` | Sol | Owns sign up, log in, Continue with Google, forgot password, the profiles and budgets tables, roles and row level security. | `tuck-conventions`, `supabase-auth`, `secure-by-design` |
| `ui-designer-apple-liquid-glass` | Sable | Owns how Tuck looks: colour, type, spacing, cards, icons and motion, in the Tuck plum-and-pink style with soft Apple-style glass surfaces. | `tuck-conventions`, `design-system` |
| `ux-designer-apple-hig` | Wren | Owns how Tuck feels to use: flows, navigation, forms, empty states, errors and accessibility, following Apple's Human Interface Guidelines. | `tuck-conventions`, `design-system`, `testing` |
| `qa-engineer` | Quinn | Tests Tuck in a real browser and with unit tests: the Plan math, login pages, phone layout, offline mode and the Agents Approve flow with a mocked GitHub API. | `tuck-conventions`, `testing`, `pwa-offline`, `budget-math`, `agent-console` |
| `netlify-engineer` | Nico | Owns deploying Tuck on Netlify: netlify.toml, public/_headers, environment variables, the build script and function limits. | `tuck-conventions`, `netlify-platform`, `pwa-offline`, `secure-by-design` |
| `copy-editor` | Hazel | Fixes small wording, typos and microcopy across Tuck pages in Tuck's friendly, no-guilt voice. Use for quick text changes. | `tuck-conventions`, `design-system` |

## Shared skills

| Skill | Used by |
| --- | --- |
| `tuck-conventions` | `orchestrator`, `agent-builder`, `software-architect`, `holiday-api-integrator`, `budget-logic-engineer`, `pwa-mobile-engineer`, `security-engineer`, `agent-console-engineer`, `supabase-auth-engineer`, `ui-designer-apple-liquid-glass`, `ux-designer-apple-hig`, `qa-engineer`, `netlify-engineer`, `copy-editor` |
| `team-handoffs` | `orchestrator`, `software-architect` |
| `agent-authoring` | `agent-builder` |
| `netlify-platform` | `software-architect`, `pwa-mobile-engineer`, `agent-console-engineer`, `netlify-engineer` |
| `secure-by-design` | `software-architect`, `security-engineer`, `agent-console-engineer`, `supabase-auth-engineer`, `netlify-engineer` |
| `nager-date-holidays` | `holiday-api-integrator` |
| `budget-math` | `holiday-api-integrator`, `budget-logic-engineer`, `qa-engineer` |
| `testing` | `budget-logic-engineer`, `ux-designer-apple-hig`, `qa-engineer` |
| `pwa-offline` | `pwa-mobile-engineer`, `qa-engineer`, `netlify-engineer` |
| `design-system` | `pwa-mobile-engineer`, `ui-designer-apple-liquid-glass`, `ux-designer-apple-hig`, `copy-editor` |
| `supabase-auth` | `security-engineer`, `agent-console-engineer`, `supabase-auth-engineer` |
| `agent-console` | `security-engineer`, `agent-console-engineer`, `qa-engineer` |

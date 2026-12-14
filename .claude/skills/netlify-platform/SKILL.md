---
name: netlify-platform
description: How Tuck is built and deployed on Netlify - netlify.toml, functions, limits, environment variables and headers. Use for deploy or function questions.
---

# Netlify platform

- `netlify.toml`: `publish = "public"`, `command = "npm run build"`, `[functions] directory = "netlify/functions"`, `node_bundler = "esbuild"`.
- The build runs `scripts/build-team.mjs`, which bundles `.claude/agents`, `.claude/skills` and `knowledge/` into `netlify/functions/_generated/team.json` so functions can import it.
- Limits (docs.netlify.com, Functions configuration): synchronous functions stop after **60 seconds**; buffered payloads up to 6 MB; background functions (15 minutes) are not available on legacy Free plans. Tuck stays synchronous and keeps agent turns short.
- Functions are ES modules (`.mjs`) exporting `default async (req, context) => Response` and `config = { path }`.
- Environment variables: public `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`; secret `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`; config `GITHUB_REPO`, `GITHUB_BRANCH`, `AGENTS_ENABLED`, `AGENT_DAILY_LIMIT`. Secrets are marked "Contains secret values".
- Netlify Blobs (`@netlify/blobs`, `getStore`) holds the daily agent-message counter.
- Security headers and the Content-Security-Policy live in `public/_headers`.

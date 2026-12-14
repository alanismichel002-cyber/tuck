# Platform facts that shape Tuck

Source: https://docs.netlify.com/build/functions/configuration/ ; https://supabase.com/docs/guides/auth ; https://date.nager.at/Api
Notes written: 2026-12-14

- Netlify synchronous functions: 60 s execution limit, 6 MB buffered payload, 1024 MB memory by default. Background functions (15 min) are not available on legacy Free plans.
- Functions are deployed from `netlify/functions/` (keep it outside the publish directory).
- `netlify.toml` settings override the Netlify UI.
- Supabase Auth issues a JWT access token to the browser; the REST API enforces row level security using that token, so functions can read the caller's own profile without a secret key.
- Nager.Date is a free, keyless JSON API with CORS, so the browser calls it directly.

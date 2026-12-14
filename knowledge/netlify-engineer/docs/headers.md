# Custom headers

Source: https://docs.netlify.com/manage/routing/headers/
Notes written: 2026-12-14

- A `_headers` file in the publish directory sets response headers: a path line, then indented `Header: value` lines.
- `/*` matches every path. Later, more specific blocks add to earlier ones.
- Tuck sets CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, and `Cache-Control: no-cache` for sw.js so updates are picked up.

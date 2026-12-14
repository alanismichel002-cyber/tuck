# Netlify Functions facts

Source: https://docs.netlify.com/build/functions/configuration/
Notes written: 2026-12-14

- Modern functions: `export default async (req, context) => new Response(...)` and `export const config = { path: '/api/x' }`. With a custom path the default `/.netlify/functions/<name>` URL is not used.
- Synchronous limit 60 s; buffered payload 6 MB.
- `.mjs` files run as ES modules: no `__dirname`; import JSON with `import data from './x.json' with { type: 'json' }` or read via `import.meta.url`.
- Environment variables: `process.env.NAME` (or `Netlify.env.get`).

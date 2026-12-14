---
name: testing
description: How Tuck is tested - node:test unit tests, Playwright browser checks, mocks for Claude, GitHub and Supabase. Use when writing or running tests.
---

# Testing

- `npm test` runs every `tests/*.test.*` file with Node's built-in `node:test`, plus the knowledge examples.
- Pure logic (`public/js/tuck-core.js`) is tested directly with fixed dates and the saved fixture `tests/fixtures/nager-us-2026.json` (real API response).
- Netlify Functions are tested by importing their handlers and injecting fake `fetch` and a fake Anthropic client. **Never** call the real Claude API, GitHub or Supabase from tests.
- Browser checks (`tests/browser.check.mjs`) use Playwright against a local static server, stub `@supabase/supabase-js` and Nager.Date, and check the phone layout at 390 x 844.
- A test name says the behaviour: "deposit moves to the business day before a holiday".

# Playwright

Source: https://playwright.dev/docs/api/class-page ; https://playwright.dev/docs/network#modify-requests
Notes written: 2026-12-14

- `const { chromium } = require('playwright'); const browser = await chromium.launch();`
- `browser.newPage({ viewport: { width: 390, height: 844 } })` for the phone layout.
- `page.route('**/*', route => route.fulfill({...}))` stubs network requests (Supabase, Nager, functions).
- `page.on('pageerror', ...)` collects uncaught errors; a release check fails on any.
- `page.screenshot({ path, fullPage: true })` for evidence.

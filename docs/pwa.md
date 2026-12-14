# Progressive Web App

## Installable
- **Android / Chrome:** HTTPS, a manifest with name, icons (192 and 512 px), `start_url` and `display: standalone`, plus a service worker. Tuck has all of these (`public/manifest.webmanifest`, `public/sw.js`). ([web.dev install criteria](https://web.dev/articles/install-criteria))
- **iPhone / Safari:** no install prompt. People use Share > Add to Home Screen; Tuck provides a 180 px `apple-touch-icon` and explains the steps on How it works. ([MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable))
- Most common mistake: a manifest or icon that 404s, which silently disables install.

## Offline
- The service worker precaches the app shell. Pages are network-first with a cache fallback, then `offline.html`. Static files are cache-first. Nager.Date is stale-while-revalidate.
- Never cached: `/api/*`, `/.netlify/*`, anything on Supabase, and every non-GET request.
- Offline promise: Home, Plan (with the plan saved on this device), How it works and Resources open in airplane mode. Verified by `tests/browser.check.mjs`.

## Do we need a native wrapper (Capacitor)?
No. Tuck needs no push notifications, background sync, contacts or app-store listing. A wrapper would add store reviews and a second build for no user benefit. Revisit if Bill Radar needs real push reminders on iPhone.

---
name: pwa-offline
description: Rules for Tuck's manifest, service worker, icons and offline behaviour. Use when touching public/sw.js, the manifest or caching.
---

# PWA and offline

- `public/manifest.webmanifest`: name, short_name, start_url `/plan.html`, display `standalone`, theme `#8C2155`, background `#FFF3F6`, icons 192 and 512 (plus maskable 512).
- `public/sw.js`: precache the app shell (`CACHE` name has a version; bump it when a precached file changes).
  - Pages: network first, fall back to cache, then `/offline.html`.
  - Static assets: cache first.
  - Nager.Date: stale while revalidate.
  - **Never** cache `/.netlify/functions/*`, Supabase (`*.supabase.co`) or any non-GET request.
- iPhone: no install prompt; users tap Share > Add to Home Screen. Needs `apple-touch-icon` (180 px) and `apple-mobile-web-app-capable`.
- Android/Chrome: installable when the manifest and a service worker with a fetch handler are present over HTTPS.
- Offline promise: Home, Plan (with saved data on this device), How it works, Resources and Offline load in airplane mode.

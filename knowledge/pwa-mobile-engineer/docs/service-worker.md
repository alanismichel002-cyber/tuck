# Service worker basics

Source: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
Notes written: 2026-12-14

- Register with `navigator.serviceWorker.register('/sw.js')`; scope defaults to the script's folder, so keep sw.js at the site root.
- `install`: precache files with `caches.open(name).addAll(list)`; `activate`: delete old caches.
- `fetch`: `event.respondWith(...)` to answer from cache or network.
- Only GET requests can be cached with the Cache API.
- A changed sw.js byte-for-byte triggers an update; bump the cache name so old files are cleared.

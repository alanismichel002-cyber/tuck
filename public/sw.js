// Tuck service worker. Bump CACHE when any file in SHELL changes.
const CACHE = 'tuck-v2';
const SHELL = [
  '/', '/index.html', '/plan.html', '/how-it-works.html', '/resources.html', '/offline.html',
  '/login.html', '/profile.html',
  '/styles.css', '/config.js', '/app.js', '/js/tuck-core.js', '/js/plan.js', '/js/login.js', '/js/profile.js',
  '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

function strategy(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET') return 'network-only';
  // Other hosts first: Nager's path also starts with /api/.
  if (url.hostname === 'date.nager.at') return 'stale-while-revalidate';
  if (url.hostname.endsWith('supabase.co')) return 'network-only';
  if (url.origin === self.location.origin && (url.pathname.startsWith('/.netlify/') || url.pathname.startsWith('/api/'))) return 'network-only';
  if (request.mode === 'navigate') return 'network-first';
  return 'cache-first';
}

self.addEventListener('fetch', (event) => {
  const s = strategy(event.request);
  if (s === 'network-only') return;
  if (s === 'network-first') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(event.request, copy));
          return res;
        })
        .catch(async () => (await caches.match(event.request, { ignoreSearch: true })) || caches.match('/offline.html'))
    );
    return;
  }
  if (s === 'stale-while-revalidate') {
    event.respondWith(caches.open(CACHE).then(async (c) => {
      const cached = await c.match(event.request);
      const fresh = fetch(event.request).then((res) => { if (res.ok) c.put(event.request, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    }));
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
    if (res.ok && (res.type === 'basic' || res.type === 'cors')) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
    }
    return res;
  })));
});

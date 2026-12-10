/* SAS Service Worker v2
   WHY allSettled instead of addAll: addAll is all-or-nothing. A single missing
   icon (404) rejected the whole install and the empty catch silently disabled
   offline caching entirely. Per-file settling keeps the shell cached regardless. */
const CACHE = 'sas-v2';
const REQUIRED = ['./module1.html', './module1.css', './module1.js', './manifest.webmanifest'];
const OPTIONAL = ['./icon.svg', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './og-preview.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(REQUIRED.map(u => c.add(new Request(u, { cache: 'reload' }))));
    await Promise.allSettled(OPTIONAL.map(u => c.add(new Request(u, { cache: 'reload' }))));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isDoc = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.webmanifest');

  if (isDoc) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
        return res;
      } catch {
        const c = await caches.open(CACHE);
        return (await c.match(req)) || (await c.match('./module1.html')) ||
          new Response('<h1>Offline</h1><p>Open once while online to cache the studio.</p>',
            { status: 503, headers: { 'Content-Type': 'text/html' } });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const cached = await c.match(req);
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
      return res;
    }).catch(() => null);
    /* WHY explicit fallback: returning undefined from respondWith throws
       TypeError. Always resolve to a real Response. */
    return cached || (await net) || new Response('', { status: 504 });
  })());
});

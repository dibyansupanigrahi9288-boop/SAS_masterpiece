/* ============================================================================
   Secret Animation Studios — Module 1 Service Worker (sw.js)
   - Per-file caching with Promise.allSettled (missing optional icons never
     break install or wipe out shell caching)
   - Network-first for HTML & manifest with offline cache fallback
   - Stale-while-revalidate for static assets guaranteed to return a Response
   - Supports SKIP_WAITING message for one-tap update toast
   ============================================================================ */

const CACHE_NAME = 'sas-module1-v3';

const REQUIRED_SHELL = [
  './module1.html',
  './module1.css',
  './module1.js',
  './manifest.webmanifest'
];

const OPTIONAL_ASSETS = [
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './og-preview.png'
];

async function cacheFileSafely(cache, url) {
  const res = await fetch(new Request(url, { cache: 'reload' }));
  if (res && res.ok) {
    await cache.put(url, res.clone());
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(REQUIRED_SHELL.map((url) => cacheFileSafely(cache, url)));
      await Promise.allSettled(OPTIONAL_ASSETS.map((url) => cacheFileSafely(cache, url)));
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isHtmlOrManifest =
    request.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.webmanifest');

  if (isHtmlOrManifest) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok) {
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch {
          const cached = (await cache.match(request)) || (await cache.match('./module1.html'));
          return cached || new Response('Offline — please reconnect to load the studio.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  // Stale-while-revalidate guaranteed to always resolve to a real Response
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);

      const networkPromise = fetch(request)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }

      const networkRes = await networkPromise;
      return networkRes || new Response('', { status: 504 });
    })()
  );
});

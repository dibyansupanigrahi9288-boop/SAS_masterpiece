/* ============================================================================
   Secret Animation Studios — Service Worker (v4)
   - Per-file Promise.allSettled caching (missing icon won't break install)
   - Query-string normalization (LOW-001) so ?v=1..?v=9 never duplicate entries
   - Network-first for HTML/manifest, stale-while-revalidate for assets
   - Guaranteed Response fallback (never undefined)
   ============================================================================ */

const CACHE_NAME = 'sas-m1-v4';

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

function normalizeCacheKey(request) {
  const url = new URL(request.url);
  if (request.mode === 'navigate' || url.pathname.endsWith('/module1.html')) {
    return './module1.html';
  }
  return url.origin + url.pathname;
}

async function cacheOne(cache, url) {
  try {
    const response = await fetch(new Request(url, { cache: 'reload' }));
    if (response && response.ok) {
      await cache.put(url, response.clone());
    }
  } catch (err) {
    console.warn(`[SW] Failed to cache: ${url}`, err);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(REQUIRED_SHELL.map((url) => cacheOne(cache, url)));
      await Promise.allSettled(OPTIONAL_ASSETS.map((url) => cacheOne(cache, url)));
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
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

  const cacheKey = normalizeCacheKey(request);

  const isDocOrManifest =
    request.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.webmanifest');

  if (isDocOrManifest) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            await cache.put(cacheKey, fresh.clone());
          }
          return fresh;
        } catch {
          const fallback = await cache.match(request, { ignoreSearch: true });
          if (fallback) return fallback;
          const shell = await cache.match('./module1.html', { ignoreSearch: true });
          if (shell) return shell;
          return new Response('Offline — reconnect to load Secret Animation Studios.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });

      const networkPromise = fetch(request)
        .then((fresh) => {
          if (fresh && fresh.ok) {
            cache.put(cacheKey, fresh.clone());
          }
          return fresh;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }

      const fresh = await networkPromise;
      return fresh || new Response('', { status: 504 });
    })()
  );
});

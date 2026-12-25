const CACHE_NAME =
  new URL(self.location.href).searchParams.get('v') || 'stacfund-v37-network-first';
const FONT_CACHE_NAME = `${CACHE_NAME}-fonts`;
const OFFLINE_URL = '/offline.html';
const MAX_CACHE_ENTRIES = 50;
const MAX_CACHE_BYTES = 5 * 1024 * 1024; // 5 MB cap per cached response

const PRECACHE_URLS = [OFFLINE_URL, '/icon-192.png?v=37'];

let lastTrimAt = 0;

async function trimCache(cacheName, maxEntries) {
  const now = Date.now();
  if (now - lastTrimAt < 10_000) return;
  lastTrimAt = now;
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i += 1) {
      if (keys[i].url.endsWith(OFFLINE_URL)) continue;
      await cache.delete(keys[i]);
    }
  } catch {
    // Ignore cache trim errors
  }
}

function isCacheableSize(response) {
  const contentLength = response.headers.get('content-length');
  if (!contentLength) return true;
  const bytes = Number(contentLength);
  return Number.isNaN(bytes) || bytes <= MAX_CACHE_BYTES;
}

function isDevModuleRequest(url) {
  return (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/v1/') ||
    url.pathname.startsWith('/v1beta/') ||
    url.pathname.startsWith('/__/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/pages/') ||
    url.pathname.startsWith('/components/') ||
    url.pathname.startsWith('/services/') ||
    url.pathname.startsWith('/utils/') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.jsx') ||
    url.pathname.endsWith('.mjs') ||
    url.searchParams.has('t') ||
    url.searchParams.has('import') ||
    url.searchParams.has('direct') ||
    url.searchParams.has('html-proxy')
  );
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  const activeCaches = new Set([CACHE_NAME, FONT_CACHE_NAME]);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cache) => {
            if (!activeCaches.has(cache)) {
              return caches.delete(cache);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  try {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // Stale-while-revalidate caching for Google Fonts stylesheets and font binaries
    if (
      url.origin === 'https://fonts.googleapis.com' ||
      url.origin === 'https://fonts.gstatic.com'
    ) {
      event.respondWith(
        caches.open(FONT_CACHE_NAME).then(async (cache) => {
          const cached = await cache.match(request);
          const networkPromise = fetch(request)
            .then((response) => {
              if (response && (response.status === 200 || response.type === 'opaque')) {
                cache.put(request, response.clone()).catch(() => {});
              }
              return response;
            })
            .catch(() => null);

          if (cached) {
            event.waitUntil(networkPromise);
            return cached;
          }
          const networkResponse = await networkPromise;
          return networkResponse || Response.error();
        })
      );
      return;
    }

    // Same-origin only for app resources; skip API/auth/Vite dev module endpoints
    if (url.origin !== self.location.origin || isDevModuleRequest(url)) {
      return;
    }

    // Navigation requests: Network-First -> cached request -> cached app shell -> /offline.html
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic' && isCacheableSize(response)) {
              const clone = response.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, clone))
                .then(() => trimCache(CACHE_NAME, MAX_CACHE_ENTRIES))
                .catch(() => {});
            }
            return response;
          })
          .catch(async () => {
            const cachedPage = await caches.match(request);
            if (cachedPage) return cachedPage;
            const cachedRoot = await caches.match('/');
            if (cachedRoot) return cachedRoot;
            const offlinePage = await caches.match(OFFLINE_URL);
            return offlinePage || new Response('Offline', { status: 503, statusText: 'Offline' });
          })
      );
      return;
    }

    // Same-origin static assets: Network-First with bounded cache fallback
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic' && isCacheableSize(response)) {
            const responseClone = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, responseClone))
              .then(() => trimCache(CACHE_NAME, MAX_CACHE_ENTRIES))
              .catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
  } catch {
    // Fallback to default browser fetch
  }
});
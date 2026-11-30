// Challenger's Handball Arena - Production Service Worker
const CACHE_NAME = 'challengers-pwa-v2';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './data.js',
  './seed_2014.js',
  './manifest.json',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logo_square.png',
  './logo_slogan.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('PWA Precache warning (some assets may be dynamic):', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Bypass non-GET requests and dynamic API calls
  if (
    req.method !== 'GET' ||
    url.hostname.includes('rf.gd') ||
    url.hostname.includes('infinityfree') ||
    url.pathname.endsWith('.php') ||
    url.pathname.includes('api.php') ||
    url.searchParams.has('action')
  ) {
    return;
  }

  // Network-First with Cache fallback strategy
  event.respondWith(
    fetch(req)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) {
          return cached;
        }
        // If navigation request fails, return cached index.html
        if (req.mode === 'navigate') {
          return caches.match('./index.html') || caches.match('./');
        }
      })
  );
});

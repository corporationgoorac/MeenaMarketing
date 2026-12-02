// sw.js (Inside /logbook/)

// 1. CACHE CONFIGURATION
// Bumped from v24 to v25 to force an immediate update
const CACHE_NAME = 'meena-logbook-v25';
const DYNAMIC_CACHE_NAME = 'meena-logbook-dynamic-v25';

// 2. APP SHELL
// All frontend files from the logbook directory
const ASSETS_TO_CACHE = [
  './',
  './icon.png',
  './index.html',
  './login.html',
  './manifest.json',
  './reports.html',
  './settings.html'
];

// 3. INSTALL EVENT
self.addEventListener('install', (event) => {
  console.log('[Logbook SW] Installing v25...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Logbook SW] Caching App Shell');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// 4. ACTIVATE EVENT
self.addEventListener('activate', (event) => {
  console.log('[Logbook SW] Activating v25...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName !== DYNAMIC_CACHE_NAME) {
              console.log('[Logbook SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// 5. FETCH EVENT (Stale-While-Revalidate: Instant Load + Background Cache Update)
self.addEventListener('fetch', (event) => {
  // Ignore non-GET requests and external API requests (like Firebase)
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Always fetch a fresh copy in the background to update the cache
      const networkFetch = fetch(event.request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          console.warn('[Logbook SW] Offline or network failed for:', event.request.url);
        });

      // Keep the service worker alive until the background update completes
      event.waitUntil(networkFetch);

      // Return cached version immediately if available; otherwise wait for network
      return cachedResponse || networkFetch;
    })
  );
});

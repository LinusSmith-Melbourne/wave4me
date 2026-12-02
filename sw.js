const CACHE_NAME = 'wave4me-shell-v18';

const SHELL_FILES = [
  '/index.html',
  '/find-my-wave.html',
  '/about.html',
  '/account.html',
  '/reset-password.html',
  '/favorites.html',
  '/guides.html',
  '/spot-guide.html',
  '/tips.html',
  '/terms.html',
  '/css/styles.css',
  '/js/partials.js',
  '/js/db.js',
  '/js/chat.js',
  '/js/liveData.js',
  '/js/recommendations.js',
  '/js/form.js',
  '/js/account.js',
  '/js/reset-password.js',
  '/js/favorites.js',
  '/js/guides.js',
  '/js/spot-guide.js',
  '/js/tips.js',
  '/manifest.json',
  '/assets/wave4me-icon.jpg',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (n) { return n !== CACHE_NAME; }).map(function (n) { return caches.delete(n); }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Cache-first for our own static shell files only. Everything else
// (Open-Meteo, WorldTides, Mapbox, Supabase, Nominatim, third-party CDN
// scripts) always goes to the network — surf conditions must never be
// served stale from a cache.
self.addEventListener('fetch', function (event) {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  if (!SHELL_FILES.includes(url.pathname)) return;

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (res) {
        return caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, res.clone());
          return res;
        });
      });
    })
  );
});

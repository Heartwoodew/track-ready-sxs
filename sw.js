const PREFIX = '/track-ready-sxs';
const CACHE = 'track-ready-sxs-offline-v3';
const PRECACHE = [
  PREFIX + '/',
  PREFIX + '/index.html',
  PREFIX + '/404.html',
  PREFIX + '/manifest.webmanifest',
  PREFIX + '/build.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// HTML, the manifest and build.json change on every publish: try the network first, fall back to cache offline.
function isFreshFirst(request, url) {
  if (request.mode === 'navigate') return true;
  const p = url.pathname;
  if (p.endsWith('/manifest.webmanifest') || p.endsWith('/build.json')) return true;
  if (p.endsWith('.html') || p.endsWith('/')) return true;
  return false;
}

function networkFirst(request, isNavigation) {
  return fetch(request)
    .then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    })
    .catch(() =>
      caches.match(request).then((cached) => {
        if (cached) return cached;
        if (isNavigation) return caches.match(PREFIX + '/index.html');
        return Response.error();
      }),
    );
}

// Immutable hashed bundles (/_expo/static/...) and other static assets: cache first.
function cacheFirst(request) {
  return caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(PREFIX + '/index.html'));
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isFreshFirst(request, url)) {
    const isNavigation = request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
    event.respondWith(networkFirst(request, isNavigation));
    return;
  }

  event.respondWith(cacheFirst(request));
});

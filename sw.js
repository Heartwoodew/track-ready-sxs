const PREFIX = '/track-ready-sxs';

const CACHE = 'track-ready-sxs-offline-v1';

const PRECACHE = [

  PREFIX + '/',

  PREFIX + '/index.html',

  PREFIX + '/404.html',

  PREFIX + '/manifest.webmanifest',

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



self.addEventListener('fetch', (event) => {

  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;



  if (url.pathname.endsWith('/build.json')) {

    event.respondWith(

      fetch(request)

        .then((response) => {

          const copy = response.clone();

          caches.open(CACHE).then((cache) => cache.put(request, copy));

          return response;

        })

        .catch(() => caches.match(request)),

    );

    return;

  }



  event.respondWith(

    caches.match(request).then((cached) => {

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

    }),

  );

});


const CACHE_NAME = 'zikir-web-v11';
const APP_FILES = [
  './',
  './index.html',
  './storage.js',
  './styles.css',
  './manifest.webmanifest',
  './assets/zikir-icon-192.png',
  './assets/zikir-icon-512.png',
  './assets/apple-touch-icon.png',
  './audio/subhanallah-tap.wav',
  './audio/elhamdulillah-tap.wav',
  './audio/allahu-ekber-tap.wav'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('zikir-web-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    }).catch(() => caches.match('./index.html'))
  );
});

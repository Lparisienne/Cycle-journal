// Service Worker — Cycle Journal v2
const CACHE = 'cycle-journal-v2';

self.addEventListener('install', e => {
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  // Just fetch from network, no caching that could cause stale 404s
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

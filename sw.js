
const CACHE_NAME = 'speeq-pwa-full-v1';
const urlsToCache = [
  '/index.html','/styles.css','/app.js','/manifest.json',
  '/data/irregular_verbs.json','/data/b1_words.json','/data/b2_words.json'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache)));
});
self.addEventListener('fetch', event => {
  event.respondWith(caches.match(event.request).then(response => response || fetch(event.request)));
});

// Keep the app shell available offline. No background peer connections.
const cacheName = 'apwem-shell-v1';
const paths = ['./', './index.html', './mesh.mjs', './app.js'];
const allowed = new Set(paths.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !allowed.has(event.request.url)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match(event.request)));
});

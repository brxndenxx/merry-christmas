/* Keeps the camera working without internet. Newest version first, saved copy if offline. */
const C = 'keepsake-2', SHELL = ['./', 'index.html', 'camera.js', 'app.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'fonts/bagel-fat-one.woff2', 'fonts/outfit.woff2', 'fonts/reenie-beanie.woff2', 'fonts/vt323.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('keepsake-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});

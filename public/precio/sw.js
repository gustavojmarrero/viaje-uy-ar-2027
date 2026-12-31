// Guarda la app para que abra sin internet. La red va primero, así una versión nueva se ve al abrir.
const CACHE = 'precio-1';
const FILES = ['/precio/', '/precio/archivo.woff2', '/precio/manifest.webmanifest', '/precio/icono-180.png', '/precio/icono-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('precio-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/precio/')) return;
  const key = e.request.mode === 'navigate' ? '/precio/' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
    if (!saved) return net;
    // Con mala señal no espera más de 2.5 segundos
    return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(ok, 2500, saved))]);
  })());
});

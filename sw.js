/* Service worker: guarda la app para que funcione sin internet. */
const VERSION = '2026-12-18-f155e40b';
const CACHE = 'mates-prueba-' + VERSION;
// La voz grabada va en su carpeta (voz-<huella>) y su almacén: al cambiar de voz se borra la vieja
const VCACHE = 'mates-prueba-voz-28105436';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './voz-28105436/index.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mates-prueba-') && k !== CACHE && k !== VCACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const path = new URL(req.url).pathname;
  if (/\/voz-[0-9a-f]+\/[0-9a-f]+\.mp3$/.test(path)) {
    // voz grabada: se guarda la primera vez que suena y luego funciona sin internet
    e.respondWith(caches.open(VCACHE).then((c) => c.match(req.url.split('?')[0]).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req.url.split('?')[0], res.clone()); return res; }))));
    return;
  }
  // Una pestaña con la versión ANTERIOR de la app aún pide la carpeta vieja «voice/»: se le da la voz
  // nueva (los nombres de archivo son los mismos: dependen solo del texto). Nunca se sirve la vieja.
  const old = path.match(/\/voice\/([0-9a-f]+\.mp3|index\.json)$/);
  if (old) {
    const u = new URL('voz-28105436/' + old[1], self.registration.scope).href;
    e.respondWith(old[1].endsWith('.mp3')
      ? caches.open(VCACHE).then((c) => c.match(u).then((hit) => hit || fetch(u).then((res) => { if (res.ok) c.put(u, res.clone()); return res; })))
      : fetch(u));
    return;
  }
  if (req.mode === 'navigate') {
    // primero lo guardado (arranque instantáneo y sin internet)
    e.respondWith(caches.open(CACHE).then((c) => c.match('./index.html').then((hit) => hit || fetch(req))).catch(() => fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});

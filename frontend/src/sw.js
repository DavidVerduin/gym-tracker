/**
 * Abre la aplicación sin red. Guarda todos sus ficheros al instalarse y nunca toca la API: de los datos se encarga la sincronización.
 * El mapa pesa más que todo lo demás: se guarda la primera vez que se usa, y desde entonces también con cada versión nueva.
 * `scripts/sw.mjs` sustituye los tres valores al construir. Una versión nueva espera a que se acepte o a que se cierre la aplicación.
 */
const VERSION = '__VERSION__', FILES = ['__FILES__'], MAPS = ['__MAPS__'], CACHE = `gym-${VERSION}`;

const used = async () => { for (const k of await caches.keys()) if (k.startsWith('gym-') && (await (await caches.open(k)).keys()).some((r) => new URL(r.url).pathname.startsWith('/mapa/'))) return true; return false; };
self.addEventListener('install', (e) => e.waitUntil(used().then((maps) => caches.open(CACHE).then((c) => c.addAll([...FILES, ...(maps ? MAPS : [])].map((f) => new Request(f, { cache: 'reload' })))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('gym-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'activar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? '/' : e.request)).then((r) => r ?? fetch(e.request).then((n) => { if (n.ok && MAPS.includes(u.pathname)) { const copy = n.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); } return n; })));
});

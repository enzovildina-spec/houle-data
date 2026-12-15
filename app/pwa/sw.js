/* Houle : fonctionne hors connexion. L'appli est servie depuis le cache et mise à jour en arrière-plan. */
const CACHE = 'houle-v2';
// Leaflet (la carte) vient d'unpkg : on le garde aussi, sinon la carte manque en mode avion.
const LEAFLET = ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
const isLeaflet = (u) => LEAFLET.indexOf(u) !== -1;
const SHELL = ['./houle.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL);
    // Leaflet : si le téléchargement échoue, l'installation continue (la carte sera mise en cache à la prochaine ouverture en ligne)
    await Promise.all(LEAFLET.map((u) => fetch(new Request(u, { mode: 'no-cors' })).then((r) => c.put(u, r)).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'GET' && isLeaflet(req.url)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req.url);
      const net = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(req.url, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('', { status: 503 });
    }));
    return;
  }
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // cartes, météo : toujours le réseau
  if (/\/(meta\.json|pres\.json|.*\.bin\.gz)$/.test(url.pathname)) return;  // données météo : jamais en cache
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/houle.html');
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(isPage ? './houle.html' : req, { ignoreSearch: true });
      const net = fetch(req).then((r) => { if (r && r.ok) c.put(isPage ? './houle.html' : req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('Hors connexion', { status: 503 });
    })
  );
});

if (typeof module !== 'undefined') module.exports = { isLeaflet, LEAFLET };

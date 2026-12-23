// Hält den Rechner offline bereit. Zuerst das Netz, damit neue Fassungen sofort ankommen, sonst der Zwischenspeicher.
const CACHE = 'taschenrechner-1';
const FILES = [
  './', 'css/style.css', 'manifest.webmanifest', 'data/kurse.json', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'calculator', 'config', 'engine', 'format', 'icons', 'notes', 'store', 'theme', 'units'].map(n => `js/${n}.js`),
  ...['open-runde-400', 'open-runde-500', 'open-runde-600', 'inter-300', 'jetbrains-mono-400'].map(n => `fonts/${n}.woff2`),
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('taschenrechner-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});

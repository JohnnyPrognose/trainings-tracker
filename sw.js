// Startet sofort aus dem Cache (auch ohne Empfang) und holt neue Versionen im Hintergrund.
const CACHE = 'training-app-v5';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const HOME = new URL('./', self.location.href).pathname;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('training-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Nur die App selbst liegt unter „./“, andere Dateien unter ihrer eigenen Adresse.
  const key = url.pathname === HOME || url.pathname === HOME + 'index.html' ? './' : e.request;
  const fresh = fetch(e.request);
  // Schlägt das Ablegen fehl (Speicher voll), wird die Seite trotzdem ausgeliefert.
  const stored = fresh.then(res => {
    if (!res.ok) return;
    const copy = res.clone();
    return caches.open(CACHE).then(c => c.put(key, copy));
  }).catch(() => {});
  e.waitUntil(stored);
  e.respondWith(caches.match(key).then(hit => hit || fresh, () => fresh));
});

/* FORGE 300 service worker — caches the app shell so it opens offline. Data lives in IndexedDB. */
const CACHE = 'forge300-v6';
const KEEP = ['forge300-img'];
const SHELL = ['./', './index.html', './manifest.webmanifest', './css/styles.css', './js/data.js', './js/guides.js', './js/analytics.js', './js/library.js', './js/transform.js', './js/store.js', './js/calc.js', './js/ui.js', './js/motion.js', './js/app.js', './js/app2.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // never cache Supabase / API calls
  // network-first for the app files so updates arrive; fall back to cache offline
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});

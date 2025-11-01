const CACHE = 'fsau-cache-v1';
const CORE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js",
  "https://fonts.googleapis.com",
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
];

// Pre-cache core assets (including cross-origin; responses may be opaque but will still work offline)
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(CORE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => (k !== CACHE) && caches.delete(k))))
  );
  self.clients.claim();
});

// Cache-first strategy with network fallback; last-resort to cached index.html for navigation
self.addEventListener('fetch', event => {
  const req = event.request;
  // For navigation requests, try cache-first then network then offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('/index.html').then(cached => cached || fetch(req).catch(() => caches.match('/index.html')))
    );
    return;
  }
  // For others, cache-first then network (and cache it)
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      try {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      } catch (e) { /* ignore */ }
      return res;
    }).catch(() => caches.match('/index.html')))
  );
});
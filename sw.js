/* Overland service worker — network-first so updates always show, cache fallback for offline launch. */
const CACHE = "overland-v2";
const SHELL = [
  "./", "./index.html", "./icon.png", "./manifest.webmanifest",
  "https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js",
  "https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css"
];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const h = url.hostname;
  // Map tiles / data APIs: let the page handle them (tiles are cached in IndexedDB separately).
  if (/arcgisonline|opentopomap|elevation-tiles|openfreemap|photon|overpass|open-meteo|nominatim/.test(h)) return;
  // App shell + MapLibre CDN: network-first (fresh when online), fall back to cache (offline launch).
  if (url.origin === location.origin || /unpkg\.com/.test(h)) {
    e.respondWith(
      fetch(req).then(r => { const cc = r.clone(); caches.open(CACHE).then(c => c.put(req, cc)); return r; })
               .catch(() => caches.match(req).then(m => m || caches.match("./index.html")))
    );
  }
});

/* ADAPT 3.0 — Scope-Isolated Service Worker
 * Only manages and prunes caches belonging to THIS ADAPT deployment's scope.
 * Never deletes caches owned by other applications on the same origin.
 */
const SCOPE_PATH = (() => {
  try {
    return new URL(self.registration.scope).pathname.replace(/[^a-z0-9]/gi, '_') || 'root';
  } catch {
    return 'root';
  }
})();

const CACHE_PREFIX = `adapt-app-${SCOPE_PATH}-`;
const CACHE_VERSION = 'v3-r3';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const LEGACY_ADAPT_CACHES = new Set([
  'adapt-v2-shell',
  'adapt-v3-shell',
  'adapt-v3-shell-r2'
]);

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './favicon.svg',
  './manifest.webmanifest',
  './js/main.js',
  './js/utils.js',
  './js/store.js',
  './js/avatar3d.js',
  './js/cameraAvatar.js',
  './js/data/catalog.js',
  './js/data/sources.js',
  './js/data/lessons.js',
  './js/data/experiments.js',
  './js/components/adaptation.js',
  './js/components/focus.js',
  './js/components/patterns.js',
  './js/components/experiments.js',
  './js/components/radar.js',
  './js/components/map90.js',
  './js/components/replay.js',
  './js/components/shareCard.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => {
            if (k === CACHE_NAME) return false;
            if (k.startsWith(CACHE_PREFIX)) return true;
            // Clean up known prior ADAPT v2/v3 caches only for this deployment
            if (LEGACY_ADAPT_CACHES.has(k) && (SCOPE_PATH === '_metavision_app_' || SCOPE_PATH === '_')) return true;
            return false;
          })
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* Network-first for same-origin app assets so updates arrive immediately while staying offline-capable. */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
  );
});

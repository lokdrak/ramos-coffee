const CACHE_NAME = 'ramos-coffee-v5';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/logo-ramos.jpeg',
  './assets/icon-ramos.jpeg',
  './styles/tokens.css',
  './styles/layout.css',
  './styles/menu.css',
  './styles/club-and-admin.css',
  './styles/modals.css',
  './scripts/main.js',
  './scripts/config/app-config.js',
  './scripts/data/category-icons.js',
  './scripts/data/menu-catalog.js',
  './scripts/services/data-service.js',
  './scripts/services/whatsapp-service.js',
  './scripts/modules/ui-feedback.js',
  './scripts/modules/menu-view.js',
  './scripts/modules/cart-drawer.js',
  './scripts/modules/club-view.js',
  './scripts/modules/about-view.js',
  './scripts/modules/admin-panel.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

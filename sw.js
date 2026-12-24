const CACHE_NAME = 'ramos-coffee-v28';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/logo-ramos.jpeg',
  './assets/icon-ramos.jpeg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './styles/tokens.css',
  './styles/layout.css',
  './styles/menu.css',
  './styles/menu-waves.css',
  './styles/splash-audio.css',
  './styles/club-and-admin.css',
  './styles/costing.css',
  './styles/modals.css',
  './scripts/main.js',
  './scripts/config/app-config.js',
  './scripts/data/category-icons.js',
  './scripts/data/menu-catalog.js',
  './scripts/data/costing-defaults.js',
  './scripts/services/data-service.js',
  './scripts/services/firebase-client.js',
  './scripts/services/whatsapp-service.js',
  './scripts/services/delivery-service.js',
  './scripts/services/costing-service.js',
  './scripts/services/loyalty-crm-service.js',
  './scripts/modules/ui-feedback.js',
  './scripts/modules/menu-view.js',
  './scripts/modules/splash-audio.js',
  './scripts/modules/cart-drawer.js',
  './scripts/modules/club-view.js',
  './scripts/modules/qr-tools.js',
  './scripts/modules/legal-modals.js',
  './scripts/modules/about-view.js',
  './scripts/modules/admin-panel.js',
  './scripts/modules/costing-charts.js',
  './scripts/modules/costing-view.js',
  './scripts/modules/inventory-view.js',
  './scripts/modules/recipe-editor-modal.js',
  './scripts/modules/loyalty-crm-view.js',
  './scripts/modules/promo-send-modal.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          APP_SHELL.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
          )
        )
      )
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

  // Imágenes/assets: Cache-First para carga rápida en móvil
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // HTML, JS, CSS y JSON: Network-First revalidando contra servidor para ver siempre la última versión
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './index.html#club';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => null);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      return null;
    })
  );
});

const SHELL_CACHE = 'kilimo-app-shell-v1';
const STATIC_CACHE = 'kilimo-static-v1';
const STATIC_PATHS = /\.(?:avif|css|gif|ico|jpe?g|js|json|png|svg|webp|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.add('/').catch((error) => {
        console.warn('Haikuwezekana kuhifadhi ukurasa wa mwanzo nje ya mtandao.', error);
      }))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('kilimo-') && ![SHELL_CACHE, STATIC_CACHE].includes(key))
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (url.pathname === '/' && response.ok) {
            return caches.open(SHELL_CACHE)
              .then((cache) => cache.put('/', response.clone()))
              .catch((error) => console.warn('Haikuwezekana kuhifadhi ukurasa wa mwanzo.', error))
              .then(() => response);
          }
          return response;
        })
        .catch(async () => (
          (await caches.match(request))
          || (await caches.match('/'))
          || Response.error()
        )),
    );
    return;
  }

  if (
    url.pathname.startsWith('/assets/')
    || url.pathname.startsWith('/icons/')
    || url.pathname === '/favicon.svg'
    || url.pathname === '/manifest.json'
    || url.pathname === '/pwa-install.js'
    || STATIC_PATHS.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        try {
          const response = await fetch(request);
          if (response.ok) {
            try {
              const cache = await caches.open(STATIC_CACHE);
              await cache.put(request, response.clone());
            } catch (error) {
              console.warn('Haikuwezekana kuhifadhi faili la programu.', error);
            }
            return response;
          }
          return cached || response;
        } catch (error) {
          if (cached) return cached;
          throw error;
        }
      })(),
    );
  }
});

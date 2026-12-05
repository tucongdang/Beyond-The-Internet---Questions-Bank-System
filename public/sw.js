/* eslint-disable no-restricted-globals */
const CACHE_NAME = 'bti-2026-qb-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/icon.svg',
  '/fonts/SVN-Gilroy_Medium.otf',
  '/fonts/SVN-Gilroy_SemiBold.otf',
  '/fonts/SVN-Gilroy_Bold.otf',
  '/fonts/SVN-Gilroy_Heavy.otf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(pathname) {
  if (pathname.startsWith('/assets/')) return true;
  return /\.(js|css|svg|png|jpg|jpeg|webp|gif|ico|woff2?|ttf|otf|json)$/i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Bypass external origins (Firebase, Google APIs, CDN)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Bypass API routes and Vite dev internals
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/__vite_ping')
  ) {
    return;
  }

  // Strategy 1: CACHE_FIRST for /fonts/*
  if (url.pathname.startsWith('/fonts/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        } catch (err) {
          return cached || new Response('', { status: 504, statusText: 'Font offline unavailable' });
        }
      })
    );
    return;
  }

  // Strategy 2: Navigation requests - Network first, fallback to cached App Shell (/index.html)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', copy).catch(() => undefined);
            });
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(request)) ||
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response('Offline - Vui lòng kiểm tra kết nối mạng.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            })
          );
        })
    );
    return;
  }

  // Strategy 3: STALE_WHILE_REVALIDATE for static assets and JS/CSS bundles
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === 'basic') {
              cache.put(request, response.clone()).catch(() => undefined);
            }
            return response;
          })
          .catch(() => undefined);

        return cached || (await networkPromise) || new Response('', { status: 504, statusText: 'Asset offline unavailable' });
      })
    );
  }
});

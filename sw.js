/* K-BOOTH — offline shell.
 *
 * Keeps the app files and icons on the device so the landing page, the solo
 * studio and the memories open without a network. Shared booths still need
 * the network. A new release only needs a bump of VERSION (and the asset
 * version in index.html) to replace the old cache.
 */
const VERSION = '2026-12-18c';
const CACHE = `k-booth-${VERSION}`;

// Big optional files (ldr-templates.js, qrcode.js) are not in this list. The
// app asks for them only when a screen needs them, and they are cached then.
const SHELL = [
  '/',
  '/index.html',
  '/styles.css?v=20261218c',
  '/boot.js?v=20261218c',
  '/config.js?v=20261218c',
  '/lang.js?v=20261218c',
  '/updates.js?v=20261218c',
  '/app.js?v=20261218c',
  '/memories.js?v=20261218c',
  '/async-session.js?v=20261218c',
  '/site.webmanifest',
  '/assets/icons/favicon.ico',
  '/assets/icons/favicon-32.png',
  '/assets/icons/favicon-16.png',
  '/assets/icons/apple-touch-icon.png',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Add each file on its own, so one missing file cannot block the rest.
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) await cache.put(url, res);
      } catch { /* try again on the next visit */ }
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('k-booth-') && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch { return; }
  // Photos, sign-in and realtime stay with Supabase; other sites are not ours.
  if (url.origin !== self.location.origin) return;

  // Pages: fresh copy first when online, saved copy when offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(request);
        if (res && res.ok) {
          const cache = await caches.open(CACHE);
          cache.put('/index.html', res.clone()).catch(() => {});
        }
        return res;
      } catch {
        const cache = await caches.open(CACHE);
        const saved = (await cache.match('/index.html')) || (await cache.match('/'));
        if (saved) return saved;
        return new Response('<h3>K-BOOTH is offline. Reconnect and try again.</h3>', {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
    })());
    return;
  }

  // App files: saved copy first, then fill the cache from the network.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: false });
    if (saved) return saved;
    try {
      const res = await fetch(request);
      if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    } catch {
      // Saved files are keyed with their ?v= query, so match on the path only.
      const fallback = await cache.match(url.pathname, { ignoreSearch: true });
      if (fallback) return fallback;
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

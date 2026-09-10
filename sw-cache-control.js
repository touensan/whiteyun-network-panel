const CACHE_VERSION = 'whiteyun-network-panel-v12-5';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const target = `${url.pathname}${url.search}`;
  const isDownloadRequest = [
    /\/__down(?:\?|$)/i,
    /\/speedtest\//i,
    /\/garbage\.php(?:\?|$)/i,
    /\/material_prod\/material_media\//i,
    /\.(?:bin|dat|test|exe|zip|m4s|gif)(?:\?|$)/i,
    /[?&]bytes=\d+(?:&|$)/i,
  ].some((pattern) => pattern.test(target));

  if (!isDownloadRequest) return;
  event.respondWith(fetch(new Request(event.request, { cache: 'no-store' })));
});

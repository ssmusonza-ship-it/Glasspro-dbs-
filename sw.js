/* GlassPro Suite offline worker. Bump VERSION whenever you upload changed files. */
const VERSION = 'glasspro-dbs-v1.84.0';
const CORE = [
  './', 'index.html', 'shower.html', 'framed.html', 'partition.html', 'balustrade.html', 'garage.html', 'gates.html', 'pergola.html', 'design.html', 'windows.html', 'erp.html', 'privacy.html',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/sc-shower.png', 'icons/sc-partition.png', 'icons/sc-balustrade.png', 'icons/sc-garage.png', 'icons/sc-gates.png', 'icons/sc-pergola.png', 'icons/sc-windows.png'
];
const FONTS = 'glasspro-fonts';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== VERSION && k !== FONTS).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: keep a copy so the typefaces work offline after the first online start
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }
      catch (err) { return new Response('', { status: 503 }); }
    }));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // App files: answer from the cache at once, refresh it in the background when online
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return c.match('index.html');
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }));
});

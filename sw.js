/* GlassPro Suite offline worker. Bump VERSION whenever you upload changed files.
   v1.86.4: online = always the newest files (network first, HTTP cache bypassed); offline = the saved copy.
   An older copy on the phone is replaced and open pages reload once, so updates show on the first open. */
const VERSION = 'glasspro-dbs-v1.107.0-labour';
const CORE = [
  './', 'index.html', 'shower.html', 'framed.html', 'partition.html', 'balustrade.html', 'garage.html', 'gates.html', 'pergola.html', 'design.html', 'windows.html', 'erp.html', 'privacy.html',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/sc-shower.png', 'icons/sc-partition.png', 'icons/sc-balustrade.png', 'icons/sc-garage.png', 'icons/sc-gates.png', 'icons/sc-pergola.png', 'icons/sc-windows.png'
];
const FONTS = 'glasspro-fonts';
const WAIT_MS = 8000;   // slow line: after this, use the saved copy and keep downloading in the background

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u =>
    fetch(new Request(u, { cache: 'reload' })).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})
  ))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const mine = k => k !== VERSION && k.indexOf('glasspro-dbs-') === 0;   // only this edition's old copies (several editions can share one web address)
    const hadOld = keys.some(mine);
    await Promise.all(keys.filter(mine).map(k => caches.delete(k)));
    await self.clients.claim();
    if (hadOld) {   // pages still showing the old version: reload them once
      const cl = await self.clients.matchAll({ type: 'window' });
      cl.forEach(c => { try { c.navigate(c.url); } catch (err) {} });
    }
  })());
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

  // App files: newest from the network when online, the saved copy when offline or very slow
  e.respondWith(caches.open(VERSION).then(async c => {
    const net = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const k = new URL(req.url); k.search = ''; c.put(k.href, res.clone()); }
      return res;
    }).catch(() => null);
    const timer = new Promise(r => setTimeout(() => r('slow'), WAIT_MS));
    const first = await Promise.race([net, timer]);
    if (first && first !== 'slow') return first;
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') { const ix = await c.match('index.html'); if (ix) return ix; }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }));
});

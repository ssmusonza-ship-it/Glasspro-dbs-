/* GlassPro Business Manager offline worker. Newest files when online, the saved copy when offline. Bump VERSION with every change. */
const VERSION='gpbm-v1.0.5',CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gpbm-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(VERSION).then(async c=>{const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(u.origin+u.pathname,r.clone());return r}).catch(()=>null);
  const first=await Promise.race([net,new Promise(r=>setTimeout(()=>r('slow'),5000))]);if(first&&first!=='slow')return first;
  const hit=await c.match(e.request,{ignoreSearch:true});if(hit){e.waitUntil(net);return hit}const r=await net;if(r)return r;
  return(e.request.mode==='navigate'&&await c.match('index.html'))||new Response('Offline',{status:503})}))});

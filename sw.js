const V="frame-compare-v3",A=["./","index.html","vergleich.html","training.html","kamera.html","style.css","app.js","training.js","kamera.js","rtc.js","reg.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"],LIB=["jsQR.js","qrcode.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(A);await Promise.all(LIB.map(f=>c.add(f).catch(()=>{})))}).then(()=>self.skipWaiting()))});
// nur eigene alte Caches löschen
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("frame-compare-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(res=>{if(res.ok)c.put(r.url.split(/[?#]/)[0],res.clone());return res}).catch(()=>hit);return hit||net}))});

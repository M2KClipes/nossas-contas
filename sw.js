// Internet primeiro; a cópia guardada só abre o app quando não há sinal. Os dados nunca ficam aqui.
const C="contas-1";
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(["./","banco.js","supabase.js","manifest.webmanifest","icone-192.png"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,y)))}return x}).catch(async()=>await caches.match(r,{ignoreSearch:true})||Response.error()))});

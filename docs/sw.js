
const version="friday-efd1ae85758ae7d3"
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(["./","./index.html","./classic.html","./assets/index-6avRPiIf.css","./assets/index-DcsDBDvb.js","./assets/worker-CFIbllZU.js"]))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('friday-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(version)
 const cached=await c.match(e.request,{ignoreSearch:true,ignoreVary:true})
 if(cached)return cached
 const r=await fetch(e.request)
 if(r.ok&&e.request.url.startsWith(self.registration.scope+'assets/'))try{await c.put(e.request,r.clone())}catch{}
 return r
 })())
})

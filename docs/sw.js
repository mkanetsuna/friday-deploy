
const version="friday-203d8a77-d623-44b1-a94d-c4206851a73a"
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(["./","./index.html","./assets/index-D89fcumj.js","./assets/index-DhqcIZb4.css","./assets/worker-CFIbllZU.js"]))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('friday-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))})

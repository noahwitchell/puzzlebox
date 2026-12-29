// Network-first so updates show up right away; the cache is the offline fallback.
// All of noahwitchell.github.io shares one cache store, so only ever clear this game's own caches.
const CACHE='puzzlebox-v3',CORE=['./','index.html','css/app.css','app.js','manifest.json','icons/shapes.svg','icons/shapes-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('puzzlebox-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(CACHE).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}))))});

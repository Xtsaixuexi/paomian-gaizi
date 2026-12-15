const cacheName='paomian-gaizi-books-v2';
const precache=['./','./index.html','./style.css','./app.js','./campus.js','./assets/math.webp','./assets/mayuan.webp','./assets/english.webp','./assets/job.webp','./assets/water.webp','./assets/linear.webp','./app.webmanifest','./assets/icon.png','./assets/small.png','./assets/desk.webp','./assets/lid.webp','./assets/class.webp','./assets/gym.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(precache)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('paomian-gaizi-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(cacheName).then(async c=>{
   const hit=await c.match(req,{ignoreSearch:true});
   return hit||fetch(req);
 }));
});


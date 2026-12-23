/* Exclusivamente interfaz pública. No almacena la señal ni las sesiones. */
const CACHE='scad-news-v0.2.18';
const SHELL=['./','./index.html','./css/app.css?v=0.2.18','./js/app.js?v=0.2.18','./js/auth.js?v=0.2.18','./js/sequence.js?v=0.2.18','./assets/logo.png','./assets/icon-180.png','./assets/icon-192.png','./assets/icon-512.png','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('scad-news-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin||e.request.headers.has('range'))return;
 const rel='./'+u.pathname.slice(new URL(self.registration.scope).pathname.length)+u.search;
 if(e.request.mode!=='navigate'&&!SHELL.includes(rel))return;
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request.mode==='navigate'?'./index.html':e.request).then(r=>r||Response.error())));
});
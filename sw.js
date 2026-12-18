const C="aquadiag-v118";
const A=["./","index.html","manifest.webmanifest","config.js","icon-192.png","icon-512.png","office.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);if(u.origin!==location.origin&&!u.hostname.endsWith("jsdelivr.net"))return;
 e.respondWith((u.origin===location.origin?fetch(e.request.url,{cache:"no-cache"}):fetch(e.request)).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r})
 .catch(()=>caches.match(e.request).then(m=>m||caches.match("index.html"))))});
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
 const t=d.title||"Aquadiag · l’équipe a une carte pour toi";
 e.waitUntil(Promise.all([self.registration.showNotification(t,{body:d.body||"Ouvre l’onglet Équipe.",tag:"aq-equipe",renotify:true,icon:"icon-192.png",badge:"icon-192.png",data:{url:d.url||"./?tab=equipe"}}),self.navigator&&self.navigator.setAppBadge&&d.nb?self.navigator.setAppBadge(d.nb).catch(()=>{}):null]))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||"./?tab=equipe",self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{for(const c of L){if("focus" in c){c.postMessage({aq:"tab",tab:"equipe"});return c.focus()}}return clients.openWindow(u)}))});

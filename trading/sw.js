const C="trading-v10",A=["./","index.html","sync.js","manifest.webmanifest","../config.js","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("trading-")&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);if(u.origin!==location.origin&&u.hostname!=="cdn.jsdelivr.net")return;
 e.respondWith((u.origin===location.origin?fetch(e.request.url,{cache:"no-cache"}):fetch(e.request)).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(C).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(m=>m||(e.request.mode==="navigate"?caches.match("index.html"):Response.error()))))});
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||"Journal de trading",{body:d.body||"",tag:d.tag||"trading",icon:"icon-192.png",data:{url:d.url||"#accueil"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const h=/^#[a-z]+$/.test(e.notification.data?.url||"")?e.notification.data.url:"#accueil",u=new URL("./"+h,self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(async l=>{for(const c of l)if(c.url.startsWith(self.registration.scope)){try{await c.navigate(u);return await c.focus()}catch(x){}}return clients.openWindow(u)}))});

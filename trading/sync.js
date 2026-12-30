/* Journal de trading : connexion et synchronisation Supabase.
   Fournit à la page les mêmes fonctions de stockage que la version Claude (window.claude.use). */
{
const C=window.AQ_CONFIG||{},$=i=>document.getElementById(i);
const sb=window.supabase&&C.url?window.supabase.createClient(C.url,C.key,{auth:{storageKey:"trading-auth"}}):null;
let uid=null,ready=false,busy=null,last=0,chan=null,seq=0,open;
const docs=new Map,subs=new Set,signed=new Promise(r=>open=r),MD={fromCache:false,hasPendingWrites:false};
const snap=p=>({id:p.split("/").pop(),exists:docs.has(p),data:()=>docs.get(p),metadata:MD});
const list=c=>({docs:[...docs.keys()].filter(k=>k.startsWith(c+"/")).sort().map(snap),metadata:MD});
const emit=c=>{for(const s of subs)if(!c||s.c===c)s.f()};
const check=r=>{if(r.error)throw{code:"unavailable",message:r.error.message};return r};

async function load(){if(!uid)return;if(busy)return busy;const at=seq;
 busy=(async()=>{const all=new Map;for(let n=0;;n+=1000){const r=check(await sb.from("trading_docs").select("col,id,data").order("col").order("id").range(n,n+999));for(const x of r.data)all.set(x.col+"/"+x.id,x.data);if(r.data.length<1000)break}
  if(at!==seq)return;/* une saisie a eu lieu pendant la lecture : on garde la version locale */
  const same=ready&&all.size===docs.size&&[...all].every(([k,v])=>JSON.stringify(docs.get(k))===JSON.stringify(v));
  docs.clear();for(const[k,v]of all)docs.set(k,v);ready=true;last=Date.now();if(!same)emit()})();
 try{await busy}catch(e){if(!ready)setTimeout(load,5000)}finally{busy=null}
 if(!ready&&at!==seq)load()}
const save=async(p,d)=>{const[col,id]=p.split("/");d=JSON.parse(JSON.stringify(d));check(await sb.from("trading_docs").upsert({user_id:uid,col,id,data:d,updated_at:new Date().toISOString()}));seq++;docs.set(p,d);emit(col)};
const doc=p=>({id:p.split("/").pop(),path:p,set:d=>save(p,d),
 update:d=>docs.has(p)?save(p,{...docs.get(p),...d}):Promise.reject({code:"invalid_argument"}),
 delete:async()=>{const[col,id]=p.split("/");check(await sb.from("trading_docs").delete().eq("user_id",uid).eq("col",col).eq("id",id));seq++;docs.delete(p);emit(col)},
 onSnapshot(f){return sub(p.split("/")[0],()=>f(snap(p)))}});
function sub(c,f){const s={c,f};subs.add(s);if(ready)queueMicrotask(f);return()=>subs.delete(s)}
const db={doc,collection:c=>({doc:i=>doc(c+"/"+(i||crypto.randomUUID())),onSnapshot:f=>sub(c,()=>f(list(c)))})};

/* photos : espace privé, un dossier par compte */
const urls=new Map;
const assets={
 async upload(b){const id=uid+"/"+crypto.randomUUID()+".jpg";check(await sb.storage.from("trading").upload(id,b,{contentType:"image/jpeg"}));urls.set(id,Promise.resolve(URL.createObjectURL(b)));return{id}},
 async delete(id){check(await sb.storage.from("trading").remove([id]));urls.delete(id)}};
window.PHOTO=id=>{if(!urls.has(id)){const p=sb.storage.from("trading").download(id).then(r=>URL.createObjectURL(check(r).data));p.catch(()=>urls.delete(id));urls.set(id,p)}return urls.get(id)};
const fill=()=>{for(const im of document.querySelectorAll("img[data-z]:not([data-ok])")){im.dataset.ok=1;window.PHOTO(im.dataset.z).then(u=>im.src=u,()=>im.alt="Photo indisponible sans connexion")}};
new MutationObserver(fill).observe(document.documentElement,{childList:true,subtree:true});

window.claude={use:async k=>{if(!sb)return null;await signed;return k==="db"?db:k==="assets"?assets:null}};

/* suivi en direct entre appareils */
function live(){if(chan)return;chan=sb.channel("trading").on("postgres_changes",{event:"*",schema:"public",table:"trading_docs"},m=>{if(!ready)return;const x=m.eventType==="DELETE"?m.old:m.new,p=x.col+"/"+x.id;if(x.user_id!==uid)return;
  if(m.eventType==="DELETE"){if(!docs.delete(p))return}else{if(JSON.stringify(docs.get(p))===JSON.stringify(x.data))return;docs.set(p,x.data)}seq++;emit(x.col)}).subscribe()}
const again=()=>{if(!document.hidden&&Date.now()-last>3000)load()};
document.addEventListener("visibilitychange",again);addEventListener("focus",again);addEventListener("online",again);setInterval(again,60000);

/* données des agents : calendrier et banques centrales */
const mkt=new Set;let mk=null,mkAt=0;
async function market(){if(!uid||Date.now()-mkAt<20000)return;mkAt=Date.now();const d=n=>new Date(Date.now()+n*864e5).toISOString();
 try{const[a,b,c,t]=await Promise.all([sb.from("trading_events").select("id,title,ccy,at,impact,forecast,previous").gte("at",d(-8)).lte("at",d(15)).order("at").limit(600),sb.from("trading_news").select("id,bank,ccy,title,link,at,important").order("at",{ascending:false}).limit(150),sb.from("trading_status").select("task,ok_at"),sb.from("trading_themes").select("devise,theme,jour,semaine,jours,suivis,total,derniers").order("semaine",{ascending:false}).limit(200)]);
  check(a);check(b);check(c);const n={events:a.data,news:b.data,status:c.data,themes:t.error?[]:t.data||[]};mk=n;for(const f of mkt)f(n)}catch(e){mkAt=0}}
window.MARKET=f=>{mkt.add(f);if(mk)f(mk);else market()};
setInterval(()=>{if(!document.hidden)market()},300000);for(const e of["focus","online"])addEventListener(e,market);document.addEventListener("visibilitychange",()=>{if(!document.hidden)market()});

/* notifications */
const FN=(C.url||"")+"/functions/v1/trading-agents",pw=new Set;let ps={st:"wait"};
const pset=(st,msg)=>{ps={st,msg};for(const f of pw)f()};
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const row=s=>{const j=s.toJSON();return{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,user_id:uid}};
async function pcheck(){if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window))return pset(ios?"ios":"no");if(Notification.permission==="denied")return pset("denied");
 try{const g=await navigator.serviceWorker.ready,s=await g.pushManager.getSubscription();if(s&&Notification.permission==="granted"){check(await sb.from("trading_push").upsert(row(s),{onConflict:"endpoint"}));pset("on")}else pset("off")}catch(e){pset("off")}}
const b64=s=>Uint8Array.from(atob((s+"=".repeat((4-s.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
window.PUSH={state:()=>ps,watch:f=>pw.add(f),
 async on(){try{if(await Notification.requestPermission()!=="granted")return pset(Notification.permission==="denied"?"denied":"off");pset("wait");const g=await navigator.serviceWorker.ready,k=await(await fetch(FN)).json(),s=await g.pushManager.getSubscription()||await g.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k.cle)});check(await sb.from("trading_push").upsert(row(s),{onConflict:"endpoint"}));pset("on");window.PUSH.test()}catch(e){pset("off","L’activation a échoué. Vérifie internet et réessaie.")}},
 async off(){try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s){check(await sb.from("trading_push").delete().eq("endpoint",s.endpoint));await s.unsubscribe()}pset("off")}catch(e){pset("on","La coupure a échoué. Réessaie.")}},
 async test(){try{const{data}=await sb.auth.getSession(),x=await(await fetch(FN,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+data.session.access_token},body:'{"test":true}'})).json();pset("on",x.envoyees?"Notification d’essai envoyée. Elle arrive dans quelques secondes.":"L’essai n’est pas parti. Coupe puis réactive les notifications.")}catch(e){pset("on","L’essai n’est pas parti. Vérifie internet et réessaie.")}}};

/* connexion */
const show=v=>{$("login").hidden=!v;document.body.classList.toggle("locked",v)};
function user(s){const n=s?.user?.id||null;if(!n){if(uid)location.reload();else show(true);return}if(uid&&uid!==n){location.reload();return}
 show(false);if(uid)return;uid=n;open();live();load();market();pcheck()}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();const b=$("login-go"),er=$("login-err");er.textContent="";if(!sb){er.textContent="Le service de connexion n’a pas pu se charger. Vérifie ta connexion internet et rouvre la page.";return}
 b.disabled=true;b.textContent="Connexion";
 const{error}=await sb.auth.signInWithPassword({email:$("login-mail").value.trim(),password:$("login-pw").value}).catch(()=>({error:{status:0}}));
 b.disabled=false;b.textContent="Se connecter";
 if(error)er.textContent=error.status===400?"E-mail ou mot de passe incorrect.":"Connexion impossible pour le moment. Vérifie internet et réessaie.";else $("login-pw").value=""});
$("logout").addEventListener("click",async()=>{if(ps.st==="on")await window.PUSH.off();sb?.auth.signOut({scope:"local"})});
if(sb)sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{if(["INITIAL_SESSION","SIGNED_IN","SIGNED_OUT"].includes(ev))user(s)},0));else show(true);

/* installation */
let ask=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;$("install").hidden=false});
$("install").addEventListener("click",async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;$("install").hidden=true});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{scope:"./"}).catch(()=>{}));
}

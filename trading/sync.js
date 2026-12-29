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

/* connexion */
const show=v=>{$("login").hidden=!v;document.body.classList.toggle("locked",v)};
function user(s){const n=s?.user?.id||null;if(!n){if(uid)location.reload();else show(true);return}if(uid&&uid!==n){location.reload();return}
 show(false);if(uid)return;uid=n;open();live();load()}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();const b=$("login-go"),er=$("login-err");er.textContent="";if(!sb){er.textContent="Le service de connexion n’a pas pu se charger. Vérifie ta connexion internet et rouvre la page.";return}
 b.disabled=true;b.textContent="Connexion";
 const{error}=await sb.auth.signInWithPassword({email:$("login-mail").value.trim(),password:$("login-pw").value}).catch(()=>({error:{status:0}}));
 b.disabled=false;b.textContent="Se connecter";
 if(error)er.textContent=error.status===400?"E-mail ou mot de passe incorrect.":"Connexion impossible pour le moment. Vérifie internet et réessaie.";else $("login-pw").value=""});
$("logout").addEventListener("click",()=>sb?.auth.signOut({scope:"local"}));
if(sb)sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{if(["INITIAL_SESSION","SIGNED_IN","SIGNED_OUT"].includes(ev))user(s)},0));else show(true);

/* installation */
let ask=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;$("install").hidden=false});
$("install").addEventListener("click",async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;$("install").hidden=true});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{scope:"./"}).catch(()=>{}));
}

/* Bureaux de l'équipe en page d'accueil (v79).
   Vue du dessus des cinq pôles ; on touche le logo, Néa parle et la caméra passe de pôle en pôle.
   Les chiffres viennent des données de l'application (S) et de la boîte de l'équipe (EQ).
   Si l'équipe a écrit le point du jour dans la table equipe_jour, ses phrases sont utilisées. */
(function(){
const OF={el:null,svg:null,vb:[0,0,1000,800],anim:0,i:-1,steps:[],playing:true,timer:0,typer:0,voice:true,started:false,jour:null};
const WHO={
  nea:{n:"Néa",r:"Direction",hex:"#6cc4ff",z:[10,10],pitch:1.1,rate:1.02},
  eva:{n:"Eva",r:"Communication",hex:"#ff7fae",z:[1,10],pitch:1.3,rate:1.05},
  jacques:{n:"Jacques",r:"Vente",hex:"#5ee08f",z:[10,1],pitch:.85,rate:1},
  leo:{n:"Léo",r:"Comptabilité",hex:"#ffa94d",z:[19,10],pitch:.95,rate:.98},
  hugo:{n:"Hugo",r:"Technique",hex:"#b49bff",z:[10,19],pitch:.75,rate:.97}
};
const ALIAS={jac:"jacques"};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const e_=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const money=n=>(n||0).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const frD=s=>{try{return new Date(s+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})}catch(e){return s}};
const pl=(n,a,b)=>n+" "+(n>1?b:a);

/* ---------- dessin isométrique ---------- */
const SZ=24,OX=500,OY=170,C=Math.cos(Math.PI/6),N=27;
const P=(x,y,z=0)=>[OX+(x-y)*C*SZ,OY+(x+y)*.5*SZ-z*SZ];
const pts=a=>a.map(p=>P(...p).map(v=>v.toFixed(1)).join(",")).join(" ");
function box(x,y,z,w,d,h,t,l,r){return `<polygon points="${pts([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]])}" fill="${l}"/><polygon points="${pts([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]])}" fill="${r}"/><polygon points="${pts([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]])}" fill="${t}"/>`}
function plant(x,y){const[px,py]=P(x,y,.9);return box(x-.35,y-.35,0,.7,.7,.9,"#3a2a22","#2a1e18","#33251e")+`<circle cx="${px}" cy="${py-10}" r="13" fill="#2f7d4f"/><circle cx="${px-8}" cy="${py-4}" r="9" fill="#256a42"/><circle cx="${px+7}" cy="${py-17}" r="8" fill="#3d9a62"/>`}
function robot(k,s){const h=WHO[k].hex;return `<g transform="scale(${s})"><g class="of-bob">
 <ellipse cx="0" cy="58" rx="30" ry="7" fill="#000" opacity=".35"/><line x1="0" y1="-62" x2="0" y2="-50" stroke="#a9bcc2" stroke-width="4"/><circle cx="0" cy="-66" r="6" fill="${h}"/>
 <rect x="-50" y="-30" width="11" height="30" rx="5.5" fill="${h}"/><rect x="39" y="-30" width="11" height="30" rx="5.5" fill="${h}"/>
 <rect x="-42" y="-50" width="84" height="66" rx="24" fill="#dfe9ec"/><rect x="-42" y="0" width="84" height="16" rx="8" fill="#000" opacity=".1"/>
 <rect x="-32" y="-40" width="64" height="44" rx="15" fill="#0d1d22"/>
 <g class="of-blink"><rect x="-19" y="-30" width="10" height="15" rx="5" fill="${h}"/><rect x="9" y="-30" width="10" height="15" rx="5" fill="${h}"/></g>
 <rect x="-10" y="-9" width="20" height="4" rx="2" fill="${h}" opacity=".85"/>
 <path d="M-24 16 h48 l-6 30 h-36z" fill="#b9cbd0"/><path d="M-24 16 h48 l-2 8 h-44z" fill="#000" opacity=".12"/></g></g>`}
function zone(k){const w=WHO[k],[x,y]=w.z,h=w.hex;const[sx,sy]=P(x+2.9,y+2.88,1.5),[rx,ry]=P(x+2.95,y+5.2,0),[lx,ly]=P(x+3.5,y+3.5,4.2);
 return `<g class="of-zone" data-k="${k}"><polygon class="of-patch" points="${pts([[x,y],[x+7,y],[x+7,y+7],[x,y+7]])}" fill="${h}" fill-opacity=".09" stroke="${h}" stroke-opacity=".55" stroke-width="2"/>
 ${box(x+5.6,y+.6,0,1,1.4,1.6,"#24343a","#172328","#1d2b31")}${box(x+1.2,y+2.6,0,3.4,1.6,.95,"#2b3c43","#1a272c","#22323a")}${box(x+2.1,y+2.7,.95,1.6,.18,1.05,"#3b4c53","#16242a","#1d2d33")}
 <polygon points="${pts([[x+2.2,y+2.88,1.08],[x+3.6,y+2.88,1.08],[x+3.6,y+2.88,1.9],[x+2.2,y+2.88,1.9]])}" fill="${h}" opacity=".85"/><ellipse cx="${sx}" cy="${sy+26}" rx="46" ry="16" fill="${h}" opacity=".12"/>
 ${box(x+2.5,y+4.7,0,.9,.9,.5,"#33454c","#1f2d32","#27383e")}${plant(x+.8,y+6.2)}
 <g transform="translate(${rx},${ry-34})">${robot(k,.62)}</g>
 <g class="of-sign" transform="translate(${lx},${ly})"><rect x="-70" y="-18" width="140" height="34" rx="17" fill="#0a1418" stroke="${h}" stroke-width="1.5" opacity=".92"/><text x="0" y="5" text-anchor="middle" font-family="Inter,sans-serif" font-size="15" font-weight="600" fill="${h}">${e_(w.r)}</text></g></g>`}
function scene(){let grid="",lamps="",wash="";for(let i=1;i<N;i++)grid+=`<polyline points="${pts([[i,0],[i,N]])}" stroke="#1a2f37" fill="none"/><polyline points="${pts([[0,i],[N,i]])}" stroke="#1a2f37" fill="none"/>`;
 for(let i=1.5;i<N-1;i+=3.3){lamps+=`<polygon points="${pts([[0,i,4.6],[0,i+2,4.6],[0,i+2,5.1],[0,i,5.1]])}" fill="#ff8f4a" opacity=".8"/><polygon points="${pts([[i,0,4.6],[i+2,0,4.6],[i+2,0,5.1],[i,0,5.1]])}" fill="#ff8f4a" opacity=".8"/>`;
  wash+=`<polygon points="${pts([[0,i,4.6],[0,i+2,4.6],[0,i+2.6,0],[0,i-.6,0]])}" fill="#ff8f4a" opacity=".05"/><polygon points="${pts([[i,0,4.6],[i+2,0,4.6],[i+2.6,0,0],[i-.6,0,0]])}" fill="#ff8f4a" opacity=".05"/>`}
 const[cx,cy]=P(4,4,.8);
 return `<defs><radialGradient id="of-vig" cx=".5" cy=".45" r=".7"><stop offset=".55" style="stop-color:#0a1418;stop-opacity:0"/><stop offset="1" style="stop-color:#0a1418;stop-opacity:.85"/></radialGradient></defs>
 <rect x="-2000" y="-2000" width="5000" height="5000" fill="#0a1418"/>
 <polygon points="${pts([[0,0,0],[0,N,0],[0,N,6],[0,0,6]])}" fill="#0f1c21"/><polygon points="${pts([[0,0,0],[N,0,0],[N,0,6],[0,0,6]])}" fill="#14252c"/>${wash}${lamps}
 <polygon points="${pts([[0,0],[N,0],[N,N],[0,N]])}" fill="#13232a"/>${grid}<polyline points="${pts([[0,N,0],[N,N,0],[N,0,0]])}" stroke="#22404a" stroke-width="3" fill="none"/>${plant(N-1.4,1.2)}${plant(1.2,N-1.4)}
 ${box(2.5,2.5,0,3,3,.8,"#2d4048","#1b292f","#233439")}<ellipse cx="${cx}" cy="${cy}" rx="34" ry="12" fill="var(--ofc)" opacity=".35"/><path d="M${cx-30} ${cy} L${cx-14} ${cy-70} L${cx+14} ${cy-70} L${cx+30} ${cy}Z" fill="var(--ofc)" opacity=".1"/>
 <g id="of-zones">${["jacques","eva","nea","leo","hugo"].map(zone).join("")}</g>
 <rect x="-2000" y="-2000" width="5000" height="5000" fill="url(#of-vig)" pointer-events="none"/>`}

/* ---------- caméra ---------- */
const ALL=[500,494,1150,680];
function zoneRect(k){const[x,y]=WHO[k].z,[cx,cy]=P(x+3.5,y+3.5,1.2);return[cx,cy,560,420]}
function fit(rect,intro){const W=OF.el.clientWidth||360,H=OF.el.clientHeight||480,wide=W>=700,a=W/H,[cx,cy,zw,zh]=rect;
 const fw=wide&&!intro?(W-400)/W:1,fh=intro?.75:wide?.78:.42,w=Math.max(zw/fw,(zh/fh)*a),h=w/a,fx=wide&&!intro?((W-400)/2)/W:.5,fy=intro?.48:wide?.5:.3;
 return[cx-fx*w,cy-fy*h,w,h]}
function cam(rect,now,intro){const to=fit(rect,intro);cancelAnimationFrame(OF.anim);
 if(reduce||now){OF.vb=to;OF.svg.setAttribute("viewBox",to.join(" "));return}
 const from=OF.vb.slice(),t0=performance.now();
 const st=t=>{let p=Math.min(1,(t-t0)/1100);p=p<.5?4*p*p*p:1-((-2*p+2)**3)/2;OF.vb=from.map((v,j)=>v+(to[j]-v)*p);OF.svg.setAttribute("viewBox",OF.vb.join(" "));if(p<1)OF.anim=requestAnimationFrame(st)};
 OF.anim=requestAnimationFrame(st)}

/* ---------- le point du jour, depuis les données ---------- */
function cname(id){const c=(S.clients||[]).find(x=>x.id===id);return c?c.nom:"—"}
function ttc(x){return(+x.ht||0)*(1+(x.tva!=null?+x.tva:(S.p&&S.p.tva)||.2))}
function build(){const t=today(),m=t.slice(0,7),patron=(S.p&&S.p.ent&&S.p.ent.prenom)||"Lucas";
 const eq=(typeof EQ!=="undefined"&&Array.isArray(EQ))?EQ:[],todo=eq.filter(x=>x.statut==="a-valider");
 const rdv=[...(S.clients||[]).filter(c=>c.rdv===t).map(c=>({t:"RDV devis · "+c.nom,tag:c.rdvH||"aujourd’hui",d:[c.adresse,c.ville].filter(Boolean).join(", ")})),
  ...(S.devis||[]).filter(d=>d.interv===t).map(d=>({t:"Intervention · "+cname(d.client),tag:d.intervH||"aujourd’hui",d:d.presta||""}))];
 const dev=(S.devis||[]).filter(d=>d.statut==="Envoyé"),devHT=dev.reduce((s,d)=>s+(+d.ht||0),0);
 const fac=(S.factures||[]).filter(f=>f.statut!=="Payée"&&f.statut!=="Annulée"),facT=fac.reduce((s,f)=>s+ttc(f),0);
 const caM=(S.factures||[]).filter(f=>(f.date||"").startsWith(m)).reduce((s,f)=>s+(+f.ht||0),0);
 const avis=(typeof avisItems==="function")?(()=>{try{return avisItems()||[]}catch(e){return[]}})():[];
 const posts=todo.filter(x=>x.sorte==="post"||x.sorte==="sms");
 const rapM=(S.rapports||[]).filter(r=>(r.date||"").startsWith(m)),plan=(S.devis||[]).filter(d=>d.statut==="Accepté"&&d.interv&&d.interv>=t).sort((a,b)=>a.interv<b.interv?-1:1);
 const rapTodo=todo.filter(x=>x.sorte==="rapport");
 let steps=[
  {who:"nea",intro:true,say:`Salut ${patron}, je viens de me réveiller. J’ai travaillé avec l’équipe pendant que tu dormais.`},
  {who:"nea",say:`Aujourd’hui, ${rdv.length?pl(rdv.length,"rendez-vous","rendez-vous")+" au programme":"aucun rendez-vous prévu"}, et ${todo.length?pl(todo.length,"proposition de l’équipe","propositions de l’équipe")+" à valider":"rien à valider de notre côté"}. On fait le tour des pôles.`,
   num:String(todo.length),unit:"à valider",items:[...rdv.slice(0,3),...todo.slice(0,3).map(x=>({t:x.titre,tag:(WHO[x.auteur]||{}).n||"",d:""}))],empty:"Rien d’urgent ce matin."},
  {who:"eva",say:avis.length||posts.length?`Côté communication, ${avis.length?pl(avis.length,"demande d’avis Google à faire","demandes d’avis Google à faire"):"pas d’avis à demander"}${posts.length?" et "+pl(posts.length,"message prêt","messages prêts"):""}.`:"Côté communication, rien en attente. Dépose une idée de post et je te l’écris.",
   num:String(avis.length+posts.length),unit:"avis et messages",items:[...avis.slice(0,3).map(a=>({t:"Avis · "+cname(a.client),tag:a.rel?"relance":"à demander",d:""})),...posts.slice(0,2).map(x=>({t:x.titre,tag:"à valider",d:""}))],empty:"Aucun avis ni message en attente."},
  {who:"jacques",say:dev.length?`Côté vente, ${pl(dev.length,"devis envoyé attend","devis envoyés attendent")} une réponse, pour ${money(devHT)} hors taxes.`:"Côté vente, aucun devis en attente de réponse.",
   num:money(devHT),unit:"HT en attente",items:dev.slice(0,4).map(d=>({t:d.id+" · "+cname(d.client),tag:(+d.relances||0)?pl(+d.relances,"relance","relances"):"envoyé",d:frD(d.date)+" · "+money(+d.ht||0)+" HT"})),empty:"Aucun devis en attente."},
  {who:"leo",say:(()=>{let k={};try{k=calc()}catch(e){}const ca=+k.caM||caM,ded=+k.dedM||0,isM=+k.isM||0,net=ca-ded-isM;
   return `Le point de Léo depuis le 1er du mois : ${money(ca)} facturés hors taxes, ${money(ded)} de charges déductibles, environ ${money(isM)} d’impôt sur les sociétés. Il te reste à peu près ${money(net)}. `+(fac.length?`${pl(fac.length,"facture attend","factures attendent")} son règlement, ${money(facT)} au total.`:"Toutes les factures sont réglées.")})(),
   num:money(facT),unit:"TTC à encaisser",items:fac.slice(0,4).map(f=>({t:f.id+" · "+cname(f.client),tag:f.statut||"",d:frD(f.date)+" · "+money(ttc(f))+" TTC"})),empty:"Aucune facture en attente."},
  {who:"hugo",say:`Côté technique, ${pl(rapM.length,"rapport fait","rapports faits")} ce mois-ci${plan.length?", et "+pl(plan.length,"intervention planifiée","interventions planifiées"):""}${rapTodo.length?". "+pl(rapTodo.length,"rapport rédigé t’attend","rapports rédigés t’attendent")+" dans l’onglet Équipe":""}.`,
   num:String(plan.length),unit:"interventions à venir",items:[...rapTodo.slice(0,2).map(x=>({t:x.titre,tag:"à valider",d:""})),...plan.slice(0,3).map(d=>({t:cname(d.client),tag:frD(d.interv)+(d.intervH?" "+d.intervH:""),d:d.presta||""}))],empty:"Aucune intervention planifiée."},
  {who:"nea",say:todo.length?`Merci l’équipe. ${patron}, ${pl(todo.length,"proposition t’attend","propositions t’attendent")} dans l’onglet Équipe. Le reste est parti selon tes règles.`:`Merci l’équipe. Rien ne t’attend, ${patron}. Bonne journée !`,
   num:String(todo.length),unit:"pour toi",items:todo.slice(0,4).map(x=>({t:x.titre,tag:(WHO[x.auteur]||{}).n||"",d:""})),empty:"Tout est à jour.",fin:true}];
 /* phrases écrites par l'équipe pour aujourd'hui (table equipe_jour) */
 const J=OF.jour;if(J&&J.date===t&&Array.isArray(J.steps)){J.steps.forEach(js=>{const k=ALIAS[js.who]||js.who;const s=steps.find((x,n)=>n>0&&x.who===k&&!x.fin&&!x.used);if(s&&js.say){s.say=k==="leo"?s.say+" "+String(js.say).slice(0,300):String(js.say).slice(0,600);s.used=true}})}
 return steps}

/* ---------- voix (synthèse vocale du téléphone) ---------- */
let VO=[];function voices(){try{VO=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang))}catch(e){VO=[]}}
if("speechSynthesis" in window){voices();speechSynthesis.onvoiceschanged=voices}
function speak(txt,k){return new Promise(res=>{const fall=()=>setTimeout(res,Math.max(3200,txt.length*55));
 if(!OF.voice||!("speechSynthesis" in window)){fall();return}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt),w=WHO[k],ks=Object.keys(WHO);u.lang="fr-FR";if(VO.length)u.voice=VO[ks.indexOf(k)%VO.length];u.pitch=w.pitch;u.rate=w.rate;
  let done=false;const end=()=>{if(!done){done=true;res()}};u.onend=end;u.onerror=end;setTimeout(end,Math.max(6000,txt.length*90));speechSynthesis.speak(u)}catch(e){fall()}})}
function hush(){try{speechSynthesis.cancel()}catch(e){}}

/* ---------- interface ---------- */
function typeSay(t){clearInterval(OF.typer);const el=OF.el.querySelector(".of-say");if(reduce){el.textContent=t;return}let k=0;el.textContent="";OF.typer=setInterval(()=>{k+=2;el.textContent=t.slice(0,k);if(k>=t.length)clearInterval(OF.typer)},30)}
function card(s){const c=OF.el.querySelector(".of-card");if(s.intro){c.classList.add("off");return}const w=WHO[s.who];
 const list=(s.items||[]).length?`<ul>${s.items.map(x=>`<li><b>${e_(x.t)}</b>${x.tag?`<span class="of-tag">${e_(x.tag)}</span>`:""}${x.d?`<em>${e_(x.d)}</em>`:""}</li>`).join("")}</ul>`:`<p class="of-empty">${e_(s.empty||"")}</p>`;
 c.innerHTML=`<div class="of-who"><svg viewBox="-60 -80 120 150" aria-hidden="true">${robot(s.who,1)}</svg><div><b>${e_(w.n)}</b><small>${e_(w.r)}</small></div></div><p class="of-big">${e_(s.num)}<span>${e_(s.unit)}</span></p>${list}${s.fin?`<button class="of-go" data-of="equipe">Ouvrir l’onglet Équipe</button>`:""}`;
 c.classList.add("off");setTimeout(()=>c.classList.remove("off"),reduce?0:450)}
async function show(n){if(!OF.steps.length)OF.steps=build();OF.i=Math.max(0,Math.min(n,OF.steps.length-1));clearTimeout(OF.timer);
 const s=OF.steps[OF.i],w=WHO[s.who];OF.el.style.setProperty("--ofc",w.hex);
 const zs=OF.el.querySelector("#of-zones");zs.classList.toggle("dim",!s.intro);zs.querySelectorAll(".of-zone").forEach(z=>z.classList.toggle("on",z.dataset.k===s.who));
 cam(s.intro?ALL:zoneRect(s.who),false,s.intro);card(s);typeSay(s.say);
 OF.el.querySelector("[data-of=prev]").disabled=OF.i===0;OF.el.querySelector("[data-of=next]").textContent=OF.i===OF.steps.length-1?"Rejouer":"Suivant";
 const me=OF.i;await speak(s.say,s.who);if(me!==OF.i||!OF.playing)return;OF.timer=setTimeout(()=>{if(me===OF.i&&OF.playing&&OF.i<OF.steps.length-1)show(OF.i+1)},1100)}
function start(){OF.started=true;OF.steps=build();OF.playing=true;OF.el.classList.add("live");try{sessionStorage.setItem("of_seen","1")}catch(e){}show(0)}
function mount(){if(OF.el)return;const app=document.getElementById("app");if(!app)return;
 const el=document.createElement("section");el.id="office";el.setAttribute("aria-label","Les bureaux de l’équipe");
 el.innerHTML=`<svg class="of-svg" viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet"></svg>
 <div class="of-top"><span>L’équipe · point du jour</span><button data-of="voice" aria-pressed="true">Voix</button></div>
 <div class="of-card off" aria-live="polite"></div>
 <div class="of-foot"><p class="of-say"></p><div class="of-ctl"><button data-of="prev" aria-label="Pôle précédent">‹</button><button data-of="play">Pause</button><button data-of="next" class="of-go">Suivant</button></div></div>
 <button class="of-start" data-of="start" aria-label="Réveiller l’équipe"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#0f2229" stroke="#26434d" stroke-width="2"/><path d="M60 18C60 18 30 54 30 72a30 30 0 0 0 60 0C90 54 60 18 60 18Z" fill="#4fb6ec"/><path d="M44 74h32M60 74v14M44 74v-8M76 74v-8" stroke="#0f2229" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="64" r="5" fill="#0f2229"/><circle cx="76" cy="64" r="5" fill="#0f2229"/><circle cx="60" cy="90" r="5" fill="#0f2229"/></svg><b>Point du jour</b><span>Touche le logo pour réveiller l’équipe</span></button>`;
 app.parentNode.insertBefore(el,app);OF.el=el;OF.svg=el.querySelector(".of-svg");OF.svg.innerHTML=scene();el.style.setProperty("--ofc",WHO.nea.hex);
 el.addEventListener("click",ev=>{const b=ev.target.closest("[data-of]");const z=ev.target.closest(".of-zone");
  if(b){const a=b.dataset.of;
   if(a==="start")start();
   else if(a==="next"){hush();if(OF.i>=OF.steps.length-1){OF.steps=build();show(0)}else show(OF.i+1)}
   else if(a==="prev"){hush();show(OF.i-1)}
   else if(a==="play"){OF.playing=!OF.playing;b.textContent=OF.playing?"Pause":"Lecture";if(OF.playing)show(OF.i);else{clearTimeout(OF.timer);hush()}}
   else if(a==="voice"){OF.voice=!OF.voice;b.setAttribute("aria-pressed",String(OF.voice));b.textContent=OF.voice?"Voix":"Muet";if(!OF.voice)hush()}
   else if(a==="equipe"){hush();OF.playing=false;const nb=document.querySelector('#nav [data-k="equipe"]');if(nb)nb.click()}
   return}
  if(z&&OF.started){const j=OF.steps.findIndex((s,n)=>n>1&&s.who===z.dataset.k);if(j>0){hush();OF.playing=false;el.querySelector("[data-of=play]").textContent="Lecture";show(j)}}});
 new ResizeObserver(()=>{const s=OF.steps[OF.i];cam(!s||s.intro?ALL:zoneRect(s.who),true,!s||s.intro)}).observe(el);
 cam(ALL,true,true);loadJour()}
async function loadJour(){try{if(typeof sb==="undefined"||!sb||typeof user==="undefined"||!user)return;const{data,error}=await sb.from("equipe_jour").select("data").maybeSingle();if(!error&&data&&data.data)OF.jour=data.data}catch(e){}}
function sync(){mount();if(!OF.el)return;const hide=tab!=="home"||(typeof CLOUD!=="undefined"&&CLOUD&&(typeof user==="undefined"||!user));
 if(hide&&!OF.el.hidden){hush();clearTimeout(OF.timer)}OF.el.hidden=hide;if(!hide&&!OF.jour)loadJour()}
const _render=render;render=function(){_render.apply(this,arguments);try{sync()}catch(e){}};
try{sync()}catch(e){}
})();

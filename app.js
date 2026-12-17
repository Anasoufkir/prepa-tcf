{
// ===================== utilitaires =====================
const $=s=>document.querySelector(s), M=()=>$('#main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LV=['A1','A2','B1','B2','C1','C2'], PTS={A1:3,A2:9,B1:15,B2:21,C1:26,C2:33};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=s=>{s=Math.max(0,s|0);return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const words=t=>(t.trim().replace(/[’']/g,"' ").match(/[\p{L}\p{N}][\p{L}\p{N}\-]*/gu)||[]).length;
const today=()=>{const d=new Date();return d.toLocaleDateString('fr-FR')+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})};
const cecrl699=s=>s<100?'A1 non atteint':s<200?'A1':s<300?'A2':s<400?'B1':s<500?'B2':s<600?'C1':'C2';
const cecrl20=n=>n<1?'A1 non atteint':n<2?'A1':n<6?'A2':n<10?'B1':n<14?'B2':n<18?'C1':'C2';
const NCLC={co:[[549,10],[523,9],[503,8],[458,7],[398,6],[369,5],[331,4]],ce:[[549,10],[524,9],[499,8],[453,7],[406,6],[375,5],[342,4]],p:[[16,10],[14,9],[12,8],[10,7],[7,6],[6,5],[4,4]]};
const nclc=(k,v)=>{for(const[m,n]of NCLC[k])if(v>=m)return n===10?'10+':String(n);return '< 4'};
const NAMES={co:'Compréhension orale',ce:'Compréhension écrite',ms:'Structures de la langue',ee:'Expression écrite',eo:'Expression orale',civ:'Examen civique'};
const GOALS={nat:{n:'Naturalisation française',l:'B2'},res:{n:'Carte de résident',l:'B1'},pluri:{n:'Carte de séjour pluriannuelle',l:'A2'},ca:{n:'Immigration au Canada (NCLC 7)',l:'B2'}};
let GOAL='nat';try{GOAL=localStorage.getItem('tcf.goal')||'nat'}catch(e){}
const lvIdx=l=>LV.indexOf(l);
const lvOf=(k,v)=>k==='ee'||k==='eo'?cecrl20(v):cecrl699(v);

// questions normalisées
const mk=(src,kind)=>src.map((r,i)=>kind==='ms'||kind==='civ'?{id:kind+i,kind,lvl:r[0],doc:'',q:r[1],opts:r[2],exp:r[3]}:kind==='co'?{id:kind+i,kind,lvl:r[0],script:r[1],q:r[2],opts:r[3],exp:r[4]}:{id:kind+i,kind,lvl:r[0],doc:r[1],q:r[2],opts:r[3],exp:r[4]});
const BANK={ce:mk(window.CE||[],'ce'),co:mk(window.CO||[],'co'),ms:mk(window.MS||[],'ms'),civ:mk(window.CIV||[],'civ')};
const prep=q=>{const o=shuffle(q.opts.map((t,i)=>({t,ok:i===0})));return{...q,o,ans:o.findIndex(x=>x.ok)}};
const DIST={25:{A1:4,A2:7,B1:8,B2:6},10:{A1:1,A2:2,B1:3,B2:2,C1:1,C2:1},39:{A1:4,A2:6,B1:10,B2:10,C1:6,C2:3},29:{A1:3,A2:5,B1:8,B2:7,C1:4,C2:2},18:{A1:2,A2:3,B1:5,B2:4,C1:3,C2:1}};
function pick(kind,n,irn){
  let pool=BANK[kind].concat(extra[kind]||[]);const d=kind==='civ'?null:DIST[n],used=new Set(),out=[];
  if(irn)pool=pool.filter(q=>lvIdx(q.lvl)<=3);
  if(d)for(const l of LV){fresh(pool.filter(q=>q.lvl===l)).slice(0,d[l]).forEach(q=>{used.add(q.id);out.push(q)})}
  if(out.length<n)for(const q of fresh(pool))if(out.length<n&&!used.has(q.id)){used.add(q.id);out.push(q)}
  const fin=out.sort((a,b)=>LV.indexOf(a.lvl)-LV.indexOf(b.lvl)).slice(0,n);markSeen(fin);return fin.map(prep);
}
let SEEN={};try{SEEN=JSON.parse(localStorage.getItem('tcf.seen')||'{}')}catch(e){}
const markSeen=qs=>{qs.forEach(q=>SEEN[q.id]=(SEEN[q.id]||0)+1);try{localStorage.setItem('tcf.seen',JSON.stringify(SEEN))}catch(e){}};
const fresh=a=>shuffle(a).sort((x,y)=>(SEEN[x.id]||0)-(SEEN[y.id]||0));
let extra={ce:[],co:[],ms:[]};
try{extra=Object.assign(extra,JSON.parse(localStorage.getItem('tcf.extra')||'{}'))}catch(e){}
const saveExtra=()=>{try{localStorage.setItem('tcf.extra',JSON.stringify(extra))}catch(e){}};

// ===================== capacités Claude =====================
let C={sample:null,tts:null,dict:null,db:null,uid:null,dl:null};
(async()=>{
  const u=window.claude?.use; if(!u)return;
  u('sample').then(x=>{C.sample=x;refreshAI()}).catch(()=>{});
  u('tts').then(x=>{C.tts=x}).catch(()=>{});
  u('downloads').then(x=>{C.dl=x;document.querySelectorAll('[data-need-dl]').forEach(e=>e.hidden=!x);document.querySelectorAll('[data-no-dl]').forEach(e=>e.hidden=!!x)}).catch(()=>{});
  u('dictation').then(x=>{C.dict=x;refreshAI()}).catch(()=>{});
  try{const [db,us]=await Promise.all([u('db'),u('user')]);if(db&&us){C.db=db;C.uid=await us.id();await loadRemote()}}catch(e){}
})();
function refreshAI(){document.querySelectorAll('[data-need-ai]').forEach(e=>e.hidden=!C.sample);document.querySelectorAll('[data-need-mic]').forEach(e=>e.hidden=!C.dict);document.querySelectorAll('[data-no-ai]').forEach(e=>e.hidden=!!C.sample)}

// ===================== historique =====================
let H=[];try{H=JSON.parse(localStorage.getItem('tcf.hist')||'[]')}catch(e){}
const saveLocal=()=>{try{localStorage.setItem('tcf.hist',JSON.stringify(H.slice(-300)))}catch(e){}};
async function loadRemote(){try{const s=await C.db.collection('data/users/'+C.uid).get();const ids=new Set(H.map(h=>h.id));let add=0;for(const d of s.docs){const v=d.data();if(v&&v.id&&!ids.has(v.id)){H.push({...v});add++}}if(add){H.sort((a,b)=>a.t-b.t);saveLocal();if(location.hash==='#progres'||location.hash===''||location.hash==='#accueil')route()}}catch(e){}}
function record(r){r.id='a'+Date.now()+Math.random().toString(36).slice(2,6);r.t=Date.now();r.date=today();H.push(r);saveLocal();if(C.db&&C.uid)C.db.doc('data/users/'+C.uid+'/'+r.id).set(r).catch(()=>{})}

// ===================== audio =====================
const VOICE={F:'airy',H:'rounded',A:'glassy'};
let speaking=false;
async function playScript(script,onEnd){
  speaking=true;
  const done=()=>{speaking=false;onEnd&&onEnd()};
  if(C.tts){try{await C.tts.speak(script.map(([s,t])=>({text:t,voice:VOICE[s]||'glassy',language:'fr'})));done();return}catch(e){}}
  const ss=window.speechSynthesis;if(!ss){done();return}
  ss.cancel();const vs=ss.getVoices().filter(v=>/^fr/i.test(v.lang));
  script.forEach(([s,t],i)=>{const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';if(vs.length)u.voice=vs[(s==='H'?1:0)%vs.length];u.pitch=s==='H'?0.85:s==='F'?1.15:1;u.rate=.95;if(i===script.length-1){u.onend=done;u.onerror=done}ss.speak(u)});
}
function stopAudio(){try{C.tts?.stop()}catch(e){}try{speechSynthesis.cancel()}catch(e){}speaking=false}
const scriptText=s=>s.map(([p,t])=>(p==='A'?'Annonce':p==='F'?'Femme':'Homme')+' : '+t).join('\n');

// ===================== IA =====================
async function ask(prompt,json=true){
  if(!C.sample)throw{message:"La correction par Claude n'est pas disponible ici."};
  return json?await C.sample.json(prompt,{modelTier:'default'}):(await C.sample(prompt,{modelTier:'default'})).text;
}
const GRID=`Grille officielle TCF (expression) : note globale sur 20 (0 = A1 non atteint, 1 = A1, 2-5 = A2, 6-9 = B1, 10-13 = B2, 14-17 = C1, 18-20 = C2). Critères : réalisation de la tâche et respect de la consigne, cohérence et cohésion, étendue et maîtrise du lexique, correction grammaticale, adéquation sociolinguistique (registre).`;
function aiHTML(r){
  if(!r||typeof r!=='object')return '<p class="err">Réponse inattendue.</p>';
  const n=Number(r.note);
  let h=(r.methode==='auto'?'<p class="note"><b>Autocorrection sans IA</b> : note estimée par analyse automatique (longueur, consigne, connecteurs, structures, lexique, erreurs fréquentes). Comparez avec les modèles et complétez la grille ci-dessous.</p>':'')+`<div class="res"><div><span>Note estimée</span><b>${isFinite(n)?esc(n):'?'} / 20</b>${isFinite(n)?esc(cecrl20(n))+(GOAL==='ca'?' · NCLC '+esc(nclc('p',n)):''):''}</div></div>`;
  if(Array.isArray(r.criteres))h+='<h4>Critères</h4><table class="stack"><thead><tr><th>Critère</th><th>Note</th><th>Commentaire</th></tr></thead><tbody>'+r.criteres.map(c=>`<tr><td>${esc(c.nom)}</td><td>${esc(c.note)}</td><td>${esc(c.commentaire)}</td></tr>`).join('')+'</tbody></table>';
  if(Array.isArray(r.erreurs)&&r.erreurs.length)h+='<h4>Erreurs à corriger</h4><table class="stack"><thead><tr><th>Vous avez écrit</th><th>Correction</th><th>Pourquoi</th></tr></thead><tbody>'+r.erreurs.map(c=>`<tr><td class="err">${esc(c.extrait)}</td><td><b>${esc(c.correction)}</b></td><td>${esc(c.explication)}</td></tr>`).join('')+'</tbody></table>';
  if(Array.isArray(r.points_forts)&&r.points_forts.length)h+='<h4>Points forts</h4><ul>'+r.points_forts.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';
  if(Array.isArray(r.conseils)&&r.conseils.length)h+='<h4>Pour progresser</h4><ul>'+r.conseils.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';
  if(r.methode==='auto'){if(Array.isArray(r.modeles)&&r.modeles.length)h+='<h4>Modèles de réponses</h4>'+r.modeles.map(m=>`<details><summary>${esc(m.label)}</summary><div class="doc">${esc(m.text)}</div></details>`).join('');}
  else if(r.version_amelioree)h+=`<h4>Version améliorée</h4><div class="doc">${esc(r.version_amelioree)}</div>`;
  if(Array.isArray(r.grille)&&r.grille.length)h+='<h4>Grille d\'autoévaluation</h4><p class="note">Cochez honnêtement : chaque case non cochée est un point à travailler.</p>'+r.grille.map((g,i)=>`<label class="chk"><input type="checkbox"> ${esc(g)}</label>`).join('');
  return h;
}
const SCHEMA=`Réponds uniquement en JSON : {"note": nombre entier 0-20, "criteres":[{"nom":"...","note":"x/5","commentaire":"..."}], "erreurs":[{"extrait":"...","correction":"...","explication":"..."}] (au maximum 10, les plus importantes), "points_forts":["..."], "conseils":["..."] (3 à 5 conseils concrets), "version_amelioree":"..."}. Écris tous les commentaires en français simple.`;
async function correctEE(tasks,ver){
  if(!C.sample&&window.AUTOEVAL)return AUTOEVAL.ee(tasks,ver);
  const p=`Tu es correcteur certifié du TCF (France Éducation International). Évalue cette épreuve d'expression écrite. ${GRID}
${ver==='irn'?"Version TCF IRN (France : intégration, résidence, nationalité ; niveaux attestés jusqu'à B2) : exercice 1 décrire = 30 à 60 mots, exercice 2 raconter = 40 à 90 mots, exercice 3 donner son avis = 40 à 90 mots. Indique dans un critère si le niveau B2 exigé pour la naturalisation est atteint.":"Consignes de longueur : tâche 1 = 60 à 120 mots, tâche 2 = 120 à 150 mots, tâche 3 = 120 à 180 mots (partie 1 synthèse des deux documents 40-60 mots, partie 2 opinion 80-120 mots)."} Hors bornes ou hors sujet : pénalise fortement.
${tasks.map((t,i)=>`--- ${t.label} ---\nConsigne : ${t.consigne}\nNombre de mots : ${words(t.text)}\nTexte du candidat :\n"""${t.text||'(vide)'}"""`).join('\n\n')}
${SCHEMA} La "version_amelioree" porte sur ${tasks.length>1?'la tâche la plus faible (indique laquelle au début)':'le texte'}, au niveau B2-C1.`;
  return ask(p);
}
async function correctEO(parts,ver){
  if(!C.sample&&window.AUTOEVAL)return AUTOEVAL.eo(parts,ver);
  const p=`Tu es examinateur certifié du TCF. Évalue cette épreuve d'expression orale${ver==='irn'?" du TCF IRN (France ; niveaux attestés jusqu'à B2 ; exercices sans préparation : entretien 3 min, obtenir des informations 3 min 30, point de vue 3 min 30). Indique dans un critère si le niveau B2 exigé pour la naturalisation est atteint":''} à partir de la transcription automatique de la parole du candidat (ignore la ponctuation et les petites erreurs de transcription, mais tiens compte du vocabulaire, de la grammaire, de la structure et de la quantité de discours). ${GRID}
${parts.map(t=>`--- ${t.label} ---\nConsigne : ${t.consigne}\nTranscription :\n"""${t.text||'(rien)'}"""`).join('\n\n')}
${SCHEMA} La "version_amelioree" est une réponse modèle de niveau B2-C1 pour la partie la plus faible.`;
  return ask(p);
}

// ===================== composants communs =====================
function qHTML(q,i,sel,{exam,reveal,played}={}){
  let h=`<div class="row"><span class="tag">${esc(q.lvl)}</span>${exam&&PTS[q.lvl]?`<span class="note">${PTS[q.lvl]} pts estimés</span>`:''}</div>`;
  if(q.kind==='co'){
    h+=`<div class="play"><button class="btn" data-play="${i}" ${exam&&played?'disabled':''}>${exam?(played?'Écoute terminée':'Écouter (une seule écoute)'):'Écouter'}</button><span class="speak" id="spk">${exam?"Comme à l'examen : une seule écoute.":'Vous pouvez réécouter autant de fois que nécessaire.'}</span></div>`;
    if(reveal)h+=`<details><summary>Transcription</summary><div class="doc">${esc(scriptText(q.script))}</div></details>`;
  }else if(q.doc)h+=`<div class="doc">${esc(q.doc)}</div>`;
  h+=`<p><b>${esc(q.q)}</b></p><div class="opts">`+q.o.map((o,j)=>{let c=sel===j?' sel':'';if(reveal){if(j===q.ans)c=' good';else if(sel===j)c=' bad'}return `<button class="opt${c}" data-opt="${j}" ${reveal?'disabled':''}><b>${'ABCD'[j]}</b><span>${esc(o.t)}</span></button>`}).join('')+'</div>';
  if(reveal)h+=`<div class="exp">${sel===q.ans?'✓ Bonne réponse.':'✗ La bonne réponse est '+'ABCD'[q.ans]+'.'} ${esc(q.exp)}</div>`;
  return h;
}
function scoreQCM(qs,ans,cap){let e=0,m=0,ok=0;const by={};qs.forEach((q,i)=>{m+=PTS[q.lvl]||1;by[q.lvl]=by[q.lvl]||[0,0];by[q.lvl][1]++;if(ans[i]===q.ans){e+=PTS[q.lvl]||1;ok++;by[q.lvl][0]++}});return{ok,n:qs.length,score:Math.round(e/m*(cap||699)),by}}

// ===================== routes =====================
const R={accueil,simulation,entrainement,cours,progres,ressources};
let EX=null,timerId=null;
function route(){
  const k=(location.hash||'#accueil').slice(1).split('-')[0];
  if(EX&&!EX.done){if(!confirm2())return}
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+k));
  (R[k]||accueil)();scrollTo(0,0);refreshAI();
}
function confirm2(){return true}
addEventListener('hashchange',()=>{if(EX&&!EX.done){stopExam()}route()});
document.addEventListener('click',e=>{const l=e.target.closest('a[href^="#"]');if(l&&l.getAttribute('href')===(location.hash||'#accueil')){e.preventDefault();if(EX&&!EX.done)stopExam();route()}});

// ===================== ACCUEIL =====================
function lastOf(k){for(let i=H.length-1;i>=0;i--){const s=H[i].s?.[k];if(s!=null)return s}return null}
function accueil(){
  const co=lastOf('co'),ce=lastOf('ce'),ee=lastOf('ee'),eo=lastOf('eo');
  const qd=prep(BANK.ce[(new Date().getDate()*7)%BANK.ce.length]);
  M().innerHTML=`
<div class="band"><div class="wrap hero">
 <div><h1>Préparez le TCF comme le jour de l'examen</h1>
 <p class="lead">Pour la France d'abord : TCF IRN (titre de séjour, carte de résident, naturalisation), TCF tout public et examen civique. Le TCF Canada et Québec est aussi disponible. Examens blancs chronométrés, cours, correction de l'écrit et de l'oral avec modèles de réponses, rapport PDF et suivi de votre niveau.</p>
 <label style="display:block;margin-top:16px;font-weight:600">Mon objectif <select id="goal" style="margin-left:8px">${Object.entries(GOALS).map(([k,g])=>`<option value="${k}" ${k===GOAL?'selected':''}>${g.n} (${g.l})</option>`).join('')}</select></label>
 <div class="row" style="margin-top:18px"><a class="btn" href="#simulation">Passer un examen blanc</a><a class="btn ghost" href="#cours">Commencer par les cours</a></div>
 <div class="kpis">
  <div><b>${co??'–'}</b><span>CO /699 ${co!=null?'· '+cecrl699(co):''}</span></div>
  <div><b>${ce??'–'}</b><span>CE /699 ${ce!=null?'· '+cecrl699(ce):''}</span></div>
  <div><b>${ee??'–'}</b><span>EE /20</span></div>
  <div><b>${eo??'–'}</b><span>EO /20</span></div>
 </div></div>
 <div class="qday" id="qday"><div class="top"><span>Question du jour · compréhension écrite</span></div><div id="qdb"></div></div>
</div></div>
<section class="pad"><div class="wrap">
 <h2>Le TCF IRN en 4 épreuves (1 h 35)</h2>
 <div class="steps">
  <div><b>20 min</b>Compréhension orale · 25 QCM, une écoute</div>
  <div><b>35 min</b>Compréhension écrite · 25 QCM</div>
  <div><b>30 min</b>Expression écrite · 3 exercices courts</div>
  <div><b>10 min</b>Expression orale · 3 exercices, sans préparation</div>
 </div>
 <p>Niveaux exigés depuis le 1<sup>er</sup> janvier 2026 : <b>A2</b> pour une première carte de séjour pluriannuelle, <b>B1</b> pour la carte de résident, <b>B2</b> pour la naturalisation, dans <b>chacune</b> des quatre épreuves (pas de moyenne). Un <b>examen civique</b> de 40 questions est aussi demandé. L'attestation TCF IRN est valable 2 ans.</p>
 <p>Le TCF tout public remplace l'écrit et l'oral obligatoires par une épreuve de <b>structures de la langue</b> (18 questions, 15 min) ; CO et CE y comptent 29 questions. Les questions vont du niveau A1 au C2, de plus en plus difficiles : les dernières rapportent le plus.</p>
 <div class="grid" style="margin-top:22px">
  ${[['Examens blancs','Simulation complète ou épreuve par épreuve, chronomètre et écoute unique.','#simulation','Simuler'],['Entraînement libre','Questions par niveau avec correction expliquée, réécoute illimitée, écrit et oral corrigés avec modèles de réponses.','#entrainement','S\'entraîner'],['Cours','Méthode de chaque épreuve, grammaire testée au TCF, connecteurs, vocabulaire et plan sur 8 semaines.','#cours','Apprendre'],['Mes progrès','Historique, score par épreuve, niveau CECRL et NCLC estimé.','#progres','Voir']].map(c=>`<div class="card"><h3>${c[0]}</h3><p>${c[1]}</p><a class="btn ghost" href="${c[2]}">${c[3]}</a></div>`).join('')}
 </div>
</div></section>`;
  $('#goal').onchange=e=>{GOAL=e.target.value;try{localStorage.setItem('tcf.goal',GOAL)}catch(x){}};
  let sel=null;const draw=()=>{$('#qdb').innerHTML=qHTML(qd,0,sel,{reveal:sel!=null})};draw();
  $('#qdb').onclick=e=>{const b=e.target.closest('[data-opt]');if(b&&sel==null){sel=+b.dataset.opt;draw()}};
}

// ===================== SIMULATION =====================
const PLANS={
 irn:{fr:1,n:'TCF IRN – intégration, résidence, nationalité',d:'CO 25 q (20 min) · CE 25 q (35 min) · EE 3 exercices (30 min) · EO 3 exercices (10 min). Niveaux A1 à B2.',ver:'irn',secs:[['co',25,20],['ce',25,35],['ee',0,30],['eo',0,10]]},
 tpc:{fr:1,n:'TCF tout public – complet',d:'CO 29 q · Structures 18 q · CE 29 q + EE 60 min et EO 12 min (épreuves complémentaires)',secs:[['co',29,25],['ms',18,15],['ce',29,45],['ee',0,60],['eo',0,12]]},
 tp:{fr:1,n:'TCF tout public – épreuves obligatoires',d:'CO 29 q · Structures 18 q · CE 29 q (1 h 25)',secs:[['co',29,25],['ms',18,15],['ce',29,45]]},
 civ:{fr:1,n:'Examen civique',d:'40 questions · 45 minutes · réussite à 32/40. Obligatoire depuis 2026 pour la carte pluriannuelle, la carte de résident et la naturalisation.',secs:[['civ',40,45]]},
 irnco:{fr:1,n:'TCF IRN – compréhension orale',d:'25 questions · 20 minutes',ver:'irn',secs:[['co',25,20]]},
 irnce:{fr:1,n:'TCF IRN – compréhension écrite',d:'25 questions · 35 minutes',ver:'irn',secs:[['ce',25,35]]},
 irnee:{fr:1,n:'TCF IRN – expression écrite',d:'3 exercices · 30 minutes · correction et modèles de réponses',ver:'irn',secs:[['ee',0,30]]},
 irneo:{fr:1,n:'TCF IRN – expression orale',d:'3 exercices · 10 minutes · dictée vocale',ver:'irn',secs:[['eo',0,10]]},
 canada:{n:'TCF Canada / Québec – examen complet',d:'CO 39 q · CE 39 q · EE 3 tâches · EO 3 tâches',secs:[['co',39,35],['ce',39,60],['ee',0,60],['eo',0,12]]},
 co:{n:'TCF Canada – compréhension orale',d:'39 questions · 35 minutes',secs:[['co',39,35]]},
 ce:{n:'TCF Canada – compréhension écrite',d:'39 questions · 60 minutes',secs:[['ce',39,60]]},
 ee:{n:'TCF Canada – expression écrite',d:'3 tâches · 60 minutes · correction et modèles de réponses',secs:[['ee',0,60]]},
 eo:{n:'TCF Canada – expression orale',d:'3 tâches · 12 minutes · dictée vocale',secs:[['eo',0,12]]},
 mini:{fr:1,n:'Mini-test de positionnement',d:'CO 10 q · CE 10 q · 20 minutes',secs:[['co',10,8],['ce',10,12]]}
};
function simulation(){
  M().innerHTML=`<section class="pad"><div class="wrap">
 <h1>Examens blancs</h1><p>Conditions réelles : chronomètre, une seule écoute en compréhension orale, correction à la fin. Un examen blanc arrêté en cours de route n'est pas enregistré.</p>
 ${[['France',1],['Canada et Québec',0]].map(([t,f])=>`<h2 style="margin-top:28px">${t}</h2>${f?`<p>Votre objectif : <b>${esc(GOALS[GOAL].n)}</b>, niveau <b>${GOALS[GOAL].l}</b> exigé dans chaque épreuve. <a href="#accueil">Changer d'objectif</a></p>`:'<p>TCF Canada et TCF Québec : même format, scores convertis en NCLC.</p>'}<div class="grid" style="margin-top:14px">${Object.entries(PLANS).filter(([k,p])=>!!p.fr===!!f).map(([k,p])=>`<div class="card"><span class="tag ${['irn','canada','tpc','tp'].includes(k)?'r':''}">${['irn','canada','tpc','tp'].includes(k)?'Complet':k==='mini'?'20 min':k==='civ'?'Civique':'Épreuve'}</span><h3>${p.n}</h3><p class="meta">${p.d}</p><button class="btn" data-start="${k}">Commencer</button></div>`).join('')}</div>`).join('')}
 <p class="note" style="margin-top:18px">Pour l'oral, autorisez la dictée vocale quand la page le demande : votre parole est transcrite puis évaluée. Sans micro, vous pouvez taper votre réponse.</p>
</div></section>`;
  M().onclick=e=>{const b=e.target.closest('[data-start]');if(b)startExam(b.dataset.start)};
}
function startExam(k,ok){
  if(window.TCFGate&&!ok){TCFGate.start(k).then(y=>{if(y)startExam(k,1)});return}
  const p=PLANS[k];
  const ver=p.ver||'tcf';
  EX={k,ver,name:p.n,secs:p.secs.map(([kind,n,min])=>({kind,min,ver,items:n?pick(kind,n,ver==='irn'):null,ans:{},played:{},qi:0,ee:kind==='ee'?shuffle(ver==='irn'?window.EE_IRN:window.EE)[0]:null,txt:{},eo:kind==='eo'?{t1:shuffle(window.EO.t1).slice(0,4),t2:shuffle(window.EO.t2)[0],t3:shuffle(window.EO.t3)[0],step:0,txt:{},chat:[]}:null})),si:0,done:false,res:{}};
  M().onclick=null;startSection();
}
function stopExam(){clearInterval(timerId);stopAudio();EX=null}
function startSection(){
  const s=EX.secs[EX.si];s.left=s.min*60;
  clearInterval(timerId);timerId=setInterval(()=>{s.left--;const t=$('#timer');if(t){t.textContent=fmt(s.left);t.classList.toggle('low',s.left<=60)}if(s.left<=0){clearInterval(timerId);endSection(true)}},1000);
  drawSection();
}
function exbar(s){return `<div class="exbar"><div class="wrap"><b>${esc(NAMES[s.kind])}</b><span>Épreuve ${EX.si+1}/${EX.secs.length}</span><span class="timer" id="timer">${fmt(s.left)}</span><button class="btn sm red" id="quit">Abandonner</button></div></div>`}
function drawSection(){
  const s=EX.secs[EX.si];
  if(s.kind==='ee')return drawEE(s,true);
  if(s.kind==='eo')return drawEO(s,true);
  const q=s.items[s.qi];
  M().innerHTML=exbar(s)+`<div class="wrap qwrap"><div class="row"><b>Question ${s.qi+1} / ${s.items.length}</b></div>
  <div class="dots">${s.items.map((_,i)=>`<button data-go="${i}" class="${s.ans[i]!=null?'a':''} ${i===s.qi?'c':''}" aria-label="Question ${i+1}">${i+1}</button>`).join('')}</div>
  <div id="q">${qHTML(q,s.qi,s.ans[s.qi],{exam:1,played:s.played[s.qi]})}</div>
  <div class="row" style="margin-top:18px"><button class="btn ghost" id="prev" ${s.qi?'':'disabled'}>Précédente</button>${s.qi<s.items.length-1?'<button class="btn" id="next">Suivante</button>':''}<button class="btn ${s.qi===s.items.length-1?'':'ghost'}" id="end">Terminer l'épreuve</button></div></div>`;
  bindExam(s);
}
function bindExam(s){
  M().onclick=e=>{
    const t=e.target;
    if(t.closest('#quit')){modal('Abandonner l\'examen ?','Vos réponses ne seront pas enregistrées.',[['Continuer',null],['Abandonner',()=>{stopExam();location.hash='#simulation';route()}]]);return}
    const o=t.closest('[data-opt]');if(o){s.ans[s.qi]=+o.dataset.opt;drawSection();return}
    const g=t.closest('[data-go]');if(g){stopAudio();s.qi=+g.dataset.go;drawSection();return}
    if(t.closest('#prev')){stopAudio();s.qi--;drawSection();return}
    if(t.closest('#next')){stopAudio();s.qi++;drawSection();return}
    if(t.closest('#end')){const left=s.items.length-Object.keys(s.ans).length;modal('Terminer cette épreuve ?',left?`Il reste ${left} question(s) sans réponse. Il n'y a pas de points négatifs : répondez à tout.`:'Vous ne pourrez plus revenir sur vos réponses.',[['Revenir',null],['Terminer',()=>endSection(false)]]);return}
    const p=t.closest('[data-play]');if(p&&!speaking){const i=s.qi;s.played[i]=1;p.disabled=true;p.textContent='Lecture…';playScript(s.items[i].script,()=>{if(EX&&EX.secs[EX.si]===s&&s.qi===i){const b=$('[data-play]');if(b)b.textContent='Écoute terminée'}})}
  };
}
function endSection(timeout){
  clearInterval(timerId);stopAudio();stopDict();
  const s=EX.secs[EX.si];
  if(s.items){const r=scoreQCM(s.items,s.ans,s.ver==='irn'?499:0);EX.res[s.kind]=r}
  if(s.kind==='ee'||s.kind==='eo'){EX.res[s.kind]={pending:true,sec:s}}
  if(EX.si<EX.secs.length-1){EX.si++;M().innerHTML=`<div class="wrap qwrap"><h2>${timeout?'Temps écoulé.':'Épreuve terminée.'}</h2><p>Épreuve suivante : <b>${esc(NAMES[EX.secs[EX.si].kind])}</b> (${EX.secs[EX.si].min} min).</p><button class="btn" id="go">Commencer</button></div>`;M().onclick=e=>{if(e.target.closest('#go'))startSection()}}
  else finishExam();
}
async function finishExam(){
  EX.done=true;const r=EX.res,s={};
  let h=`<section class="pad"><div class="wrap"><h1>Résultats</h1><p class="meta">${esc(EX.name)} · ${today()}</p><div class="res">`;
  const irn=EX.ver==='irn',G=GOALS[GOAL];
  if(r.civ){s.civ=r.civ.ok;const okc=r.civ.ok>=32;h+=`<div><span>Examen civique</span><b>${r.civ.ok}/40</b>${okc?'Réussi (32 bonnes réponses minimum)':'Non réussi : il faut 32 bonnes réponses'}</div>`}
  for(const k of ['co','ms','ce'])if(r[k]){s[k]=r[k].score;const lv=cecrl699(r[k].score);h+=`<div><span>${NAMES[k]}</span>${irn?`<b>${lv}</b>niveau estimé (le TCF IRN atteste jusqu'à B2)`:`<b>${r[k].score}</b>/699 · ${lv}${k!=='ms'?' · NCLC '+nclc(k,r[k].score):''}`}<br><span class="note">${r[k].ok}/${r[k].n} bonnes réponses${GOAL!=='ca'?' · objectif '+G.l+' : '+(lvIdx(lv)>=lvIdx(G.l)?'atteint ✓':'pas encore'):''}</span></div>`}
  h+=`</div><div class="aibox" id="pdfbox"><b>Rapport PDF</b><p class="note" id="pdfst">Le rapport réunit vos scores, votre niveau, vos productions corrigées et toutes les questions à revoir avec leur explication.</p><button class="btn" id="pdfbtn" data-need-dl ${C.dl?'':'hidden'} disabled>Préparation du rapport…</button><span data-no-dl class="note" ${C.dl?'hidden':''}>Le téléchargement n'est pas disponible dans cette vue : ouvrez la plateforme dans claude.ai.</span></div><div id="prod"></div>`;
  const qs=['co','ms','ce'].filter(k=>r[k]);if(r.civ){const by=r.civ.by;h+='<h2>Examen civique par thème</h2><div class="bars">'+Object.entries(by).map(([t,b])=>`<div class="r"><span>${esc(t)}</span><span class="t"><i style="width:${Math.round(b[0]/b[1]*100)}%"></i></span><span>${b[0]}/${b[1]}</span></div>`).join('')+'</div>'}
  if(qs.length){h+='<h2>Réussite par niveau</h2><div class="bars">';for(const k of qs)for(const l of LV){const b=r[k].by[l];if(b)h+=`<div class="r"><span>${k.toUpperCase()} · ${l}</span><span class="t"><i style="width:${Math.round(b[0]/b[1]*100)}%"></i></span><span>${b[0]}/${b[1]}</span></div>`}h+='</div>'}
  h+=`<h2>Correction détaillée</h2><div id="corr"></div><div class="row" style="margin-top:20px"><a class="btn" href="#progres">Voir mes progrès</a><a class="btn ghost" href="#simulation">Nouvel examen</a></div></div></section>`;
  M().innerHTML=h;
  const corr=[],flat=[];for(const sec of EX.secs)if(sec.items)sec.items.forEach((q,i)=>{corr.push(`<details style="margin:8px 0"><summary>${NAMES[sec.kind]} · Q${i+1} (${esc(q.lvl)}) ${sec.ans[i]===q.ans?'✓':'✗'}</summary>${qHTML(q,flat.length,sec.ans[i],{reveal:1})}</details>`);flat.push(q)});
  $('#corr').innerHTML=corr.join('')||'<p>Les productions sont évaluées ci-dessus.</p>';
  const X=EX;X.ai={};X.date=today();
  M().onclick=e=>{const p=e.target.closest('[data-play]');if(p&&!speaking)playScript(flat[+p.dataset.play].script);if(e.target.closest('#pdfbtn'))examPDF(X)};
  const ready=()=>{record(rec);const b=$('#pdfbtn');if(b){b.disabled=false;b.textContent='Télécharger le rapport PDF'}};
  // productions
  const prod=$('#prod'),rec={kind:EX.k,name:EX.name,s};
  const jobs=[];
  if(r.ee){const sec=r.ee.sec;jobs.push(['ee',sec])}
  if(r.eo){const sec=r.eo.sec;jobs.push(['eo',sec])}
  if(!jobs.length){ready();return}
  prod.innerHTML=jobs.map(([k])=>`<div class="aibox" id="ai-${k}"><h3>${NAMES[k]}</h3><p>${C.sample?'Correction par Claude en cours…':'Autocorrection en cours…'}</p></div>`).join('');
  for(const [k,sec] of jobs){
    try{const res=k==='ee'?await correctEE(eeTasks(sec),sec.ver):await correctEO(eoParts(sec),sec.ver);X.ai[k]=res;const n=Math.round(Number(res.note));if(isFinite(n))s[k]=n;$('#ai-'+k).innerHTML=`<h3>${NAMES[k]}</h3>`+aiHTML(res)}
    catch(e){$('#ai-'+k).innerHTML=`<h3>${NAMES[k]}</h3><p class="err">Correction impossible : ${esc(e.message||e.code||'erreur')}.</p>`}
  }
  ready();
}

// ===================== RAPPORTS PDF =====================
const loadScript=src=>new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=ko;document.head.appendChild(sc)});
async function loadPDFLib(){if(window.jspdf)return;try{await loadScript('vendor/jspdf.umd.min.js')}catch(e){}if(window.jspdf)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){}if(!window.jspdf)throw{message:"la bibliothèque PDF n'a pas pu se charger"}}
async function savePDF(doc,filename,st){
  if(!C.dl){st&&(st.textContent="Téléchargement indisponible dans cette vue.");return}
  try{await C.dl.save({filename,data:doc.output('blob')});st&&(st.textContent='Rapport enregistré : '+filename)}
  catch(e){try{await C.dl.save({filename,data:new Uint8Array(doc.output('arraybuffer'))});st&&(st.textContent='Rapport enregistré : '+filename)}catch(e2){st&&(st.textContent='Téléchargement annulé ou refusé ('+(e2.code||e2.message||'erreur')+').')}}
}
const fileDate=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function examData(X){
  const r=X.res,G=GOALS[GOAL],irn=X.ver==='irn',ca=GOAL==='ca',scores=[],bars=[],pri=[],wrong=[],prods=[];let total=0;
  if(r.civ)scores.push({label:'Examen civique',value:`${r.civ.ok}/40 - ${r.civ.ok>=32?'réussi':'non réussi (32 bonnes réponses requises)'}`,ok:r.civ.ok>=32});
  for(const k of ['co','ms','ce'])if(r[k]){const lv=cecrl699(r[k].score);scores.push({label:NAMES[k],value:(irn?`Niveau ${lv}`:`${r[k].score}/699 - ${lv}`)+(ca&&k!=='ms'?` - NCLC ${nclc(k,r[k].score)}`:'')+` (${r[k].ok}/${r[k].n} bonnes réponses)`+(!ca&&k!=='ms'?` - objectif ${G.l} ${lvIdx(lv)>=lvIdx(G.l)?'atteint':'non atteint'}`:''),ok:k==='ms'?undefined:ca?r[k].score>=(k==='co'?458:453):lvIdx(lv)>=lvIdx(G.l)})}
  for(const k of ['ee','eo'])if(r[k]){const a=X.ai[k],n=a&&isFinite(Number(a.note))?Math.round(Number(a.note)):null;scores.push({label:NAMES[k],value:n==null?'non corrigée':`${n}/20 - ${cecrl20(n)}`+(ca?` - NCLC ${nclc('p',n)}`:` - objectif ${G.l} ${lvIdx(cecrl20(n))>=lvIdx(G.l)?'atteint':'non atteint'}`),ok:n==null?undefined:ca?n>=10:lvIdx(cecrl20(n))>=lvIdx(G.l)})}
  if(r.civ){for(const [t,b] of Object.entries(r.civ.by)){bars.push({label:t,ok:b[0],n:b[1]});if(b[0]/b[1]<0.8)pri.push(`Examen civique - « ${t} » : ${b[0]}/${b[1]}. Révisez ce thème (cours « L'examen civique »).`)}}
  for(const k of ['co','ms','ce'])if(r[k])for(const l of LV){const b=r[k].by[l];if(b){bars.push({label:`${k.toUpperCase()} - ${l}`,ok:b[0],n:b[1]});if(b[0]/b[1]<0.5&&lvIdx(l)<=lvIdx(ca?'B2':G.l))pri.push(`${NAMES[k]} niveau ${l} : ${b[0]}/${b[1]}. ${k==='co'?'Écoutez des documents de ce niveau chaque jour et relisez le cours « Réussir la compréhension orale ».':k==='ce'?'Travaillez le repérage des idées et des connecteurs (cours « Réussir la compréhension écrite »).':'Revoyez les cours de grammaire correspondants.'}`)}}
  for(const k of ['ee','eo'])if(r[k]){const a=X.ai[k];if(a&&Array.isArray(a.conseils))a.conseils.slice(0,3).forEach(c=>pri.push(`${NAMES[k]} : ${c}`))}
  for(const sec of X.secs)if(sec.items)sec.items.forEach((q,i)=>{total++;const a=sec.ans[i];if(a!==q.ans)wrong.push({sec:NAMES[sec.kind],n:i+1,lvl:q.lvl,doc:q.kind==='co'?'Transcription : '+scriptText(q.script):q.doc,q:q.q,yours:a==null?'(pas de réponse)':'ABCD'[a]+' - '+q.o[a].t,good:'ABCD'[q.ans]+' - '+q.o[q.ans].t,exp:q.exp})});
  if(r.ee){const sec=r.ee.sec;prods.push({title:'Expression écrite',parts:eeTasks(sec).map(t=>({...t,words:words(t.text)})),ai:X.ai.ee})}
  if(r.eo){const sec=r.eo.sec;prods.push({title:'Expression orale (transcription)',parts:eoParts(sec),ai:X.ai.eo})}
  const next=[];
  if(r.civ)next.push(r.civ.ok>=32?'Vous dépassez le seuil : refaites un examen civique blanc la semaine précédant l\'examen.':'Visez au moins 36/40 à l\'entraînement pour avoir une marge le jour J.');
  if(wrong.length)next.push(`Relisez les ${wrong.length} questions ci-dessus et refaites une série d'entraînement sur vos niveaux les plus faibles.`);
  next.push(ca?'Objectif Entrée express : NCLC 7 dans chaque épreuve (CO 458, CE 453, EE et EO 10/20).':`Objectif ${G.n} : niveau ${G.l} dans chacune des quatre épreuves, sans compensation.`);
  next.push('Repassez un examen blanc complet dans 7 à 10 jours pour mesurer vos progrès.');
  const fails=scores.filter(x=>x.ok===false).map(x=>x.label);
  return{name:X.name,date:X.date,goal:ca?G.n:`${G.n} (${G.l})`,scores,bars,priorities:pri.slice(0,10),wrong,prods,total,civ:!!r.civ,next,
    verdict:scores.some(x=>x.ok!=null)?(fails.length?`Objectif pas encore atteint en : ${fails.join(', ')}.`:'Objectif atteint dans toutes les épreuves évaluées.'):'',verdictOk:!fails.length};
}
async function examPDF(X){
  if(window.TCFGate&&!TCFGate.can('pdf'))return TCFGate.upsell('pdf');
  const st=$('#pdfst'),b=$('#pdfbtn');b.disabled=true;st.textContent='Création du PDF…';
  try{await loadPDFLib();const doc=TCFPDF.exam(examData(X));await savePDF(doc,`rapport-tcf-${X.k}-${fileDate()}.pdf`,st)}
  catch(e){st.textContent='Impossible de créer le PDF : '+(e.message||e.code||'erreur')}
  b.disabled=false;
}
async function progressPDF(){
  if(window.TCFGate&&!TCFGate.can('pdf'))return TCFGate.upsell('pdf');
  const st=$('#ppst');st.textContent='Création du PDF…';
  try{await loadPDFLib();const G=GOALS[GOAL],ca=GOAL==='ca';
    const rows=['co','ce','ms','ee','eo'].map(k=>{const v=lastOf(k);if(v==null)return{label:NAMES[k],value:'pas encore de résultat'};const lv=lvOf(k,v);return{label:NAMES[k],value:`${v}${k==='ee'||k==='eo'?'/20':'/699'} - ${lv}`+(ca&&k!=='ms'?` - NCLC ${nclc(k==='ee'||k==='eo'?'p':k,v)}`:''),ok:k==='ms'?undefined:lvIdx(lv)>=lvIdx(G.l)}});
    const civ=lastOf('civ');
    const doc=TCFPDF.progress({date:today(),goal:ca?G.n:`${G.n} (${G.l})`,rows,civ:civ!=null?`Dernier examen civique blanc : ${civ}/40 (${civ>=32?'réussi':'32 requis'}).`:'',
      hist:H.slice(-40).reverse().map(h=>`${h.date} - ${h.name} : ${Object.entries(h.s||{}).map(([k,v])=>(NAMES[k.replace('tr_','')]||k)+' '+v+(k==='ee'||k==='eo'?'/20':k==='civ'?'/40':'/699')).join(', ')}${h.n?` (${h.ok}/${h.n})`:''}`),
      next:rows.filter(x=>x.ok===false).map(x=>`${x.label} : en dessous de ${G.l}, à travailler en priorité.`).concat(['Faites au moins un examen blanc complet par semaine.','Utilisez la correction de Claude pour chaque production écrite et orale.'])});
    await savePDF(doc,`bilan-tcf-${fileDate()}.pdf`,st)}
  catch(e){st.textContent='Impossible de créer le PDF : '+(e.message||e.code||'erreur')}
}

// ===================== EXPRESSION ÉCRITE =====================
function eeTasks(s){const e=s.ee,m=e.m||{};if(s.ver==='irn')return [1,2,3].map(i=>({label:'Exercice '+i,consigne:e['t'+i],text:s.txt[i]||'',model:m['t'+i]}));return [{label:'Tâche 1',consigne:e.t1,text:s.txt[1]||'',model:m.t1},{label:'Tâche 2',consigne:e.t2,text:s.txt[2]||'',model:m.t2},{label:'Tâche 3',model:m.t3,consigne:`Thème : ${e.t3.theme}. ${e.t3.d1} ${e.t3.d2} Partie 1 : présentez les deux points de vue (40-60 mots). Partie 2 : donnez votre opinion argumentée (80-120 mots).`,text:s.txt[3]||''}]}
const LIM={1:[60,120],2:[120,150],3:[120,180]},LIMI={1:[30,60],2:[40,90],3:[40,90]};
function drawEE(s,exam,only){
  const e=s.ee,ts=only?[only]:[1,2,3];
  const irn=s.ver==='irn',T=irn?'Exercice':'Tâche';
  const cons=irn?{1:e.t1,2:e.t2,3:e.t3}:{1:e.t1,2:e.t2,3:`<b>${esc(e.t3.theme)}</b><div class="doc">${esc(e.t3.d1)}</div><div class="doc">${esc(e.t3.d2)}</div>Rédigez un article en deux parties : <b>1)</b> présentez les deux points de vue avec vos mots (40 à 60 mots) ; <b>2)</b> donnez votre opinion argumentée (80 à 120 mots). Total : 120 à 180 mots.`};
  M().innerHTML=(exam?exbar(s):'')+`<div class="wrap qwrap">${exam?(irn?'<p>TCF IRN : 3 exercices en 30 minutes. Conseil : 7 min pour l\'exercice 1, 10 min pour chacun des deux autres, 3 min de relecture. Respectez le nombre de mots.</p>':'<p>Répondez aux 3 tâches. Conseil : 10 min pour la tâche 1, 20 min pour la tâche 2, 25 min pour la tâche 3, 5 min de relecture.</p>'):''}
  ${ts.map(i=>`<h3>${T} ${i}</h3><p>${i===3&&!irn?cons[3]:esc(cons[i])}</p><textarea id="ee${i}" data-t="${i}" spellcheck="false" placeholder="Écrivez ici…">${esc(s.txt[i]||'')}</textarea><div class="wc" id="wc${i}"></div>`).join('')}
  <div class="row" style="margin-top:18px">${exam?'<button class="btn" id="end">Terminer et faire corriger</button>':`<button class="btn" id="corrige">${C.sample?'Faire corriger par Claude':'Corriger mon texte'}</button>`}</div>
  <div id="eeres"></div></div>`;
  const upd=i=>{const n=words(s.txt[i]||''),[a,b]=(s.ver==='irn'?LIMI:LIM)[i],w=$('#wc'+i);w.textContent=`${n} mots (attendu : ${a} à ${b})`;w.className='wc '+(n===0?'':n<a||n>b?'bad':'ok')};
  ts.forEach(upd);
  M().oninput=ev=>{const t=ev.target.dataset.t;if(t){s.txt[t]=ev.target.value;upd(t);try{localStorage.setItem('tcf.eedraft',JSON.stringify(s.txt))}catch(e){}}};
  M().onclick=async ev=>{
    if(exam){if(ev.target.closest('#quit'))return modal('Abandonner l\'examen ?','Vos réponses ne seront pas enregistrées.',[['Continuer',null],['Abandonner',()=>{stopExam();location.hash='#simulation';route()}]]);
      if(ev.target.closest('#end'))return modal('Terminer l\'expression écrite ?','Vos textes seront envoyés à la correction à la fin de l\'examen.',[['Revenir',null],['Terminer',()=>endSection(false)]]);return}
    if(ev.target.closest('#corrige')){const b=ev.target.closest('#corrige');b.disabled=true;b.textContent='Correction en cours…';const out=$('#eeres');
      try{const tasks=eeTasks(s).filter((_,i)=>ts.includes(i+1));const r=await correctEE(tasks,s.ver);out.innerHTML='<div class="aibox">'+aiHTML(r)+'</div>';const n=Math.round(Number(r.note));if(isFinite(n))record({kind:'ee-t'+ts.join(''),name:'Entraînement EE tâche '+ts.join(', '),s:{ee:n}})}
      catch(e){out.innerHTML=`<p class="err">${esc(e.message||e.code||'Erreur')}</p>`}
      b.disabled=false;b.textContent='Faire corriger à nouveau'}
  };
}

// ===================== EXPRESSION ORALE =====================
function eoParts(s){const o=s.eo,MO=window.MOD_EO||{t1:{},t3:{}};return [{idx:1,label:'Tâche 1 – entretien dirigé',consigne:o.t1.join(' / '),text:o.txt[1]||'',model:o.t1.map(q=>MO.t1[q]?q+'\n'+MO.t1[q]:'').filter(Boolean).join('\n\n')},{idx:2,label:'Tâche 2 – interaction (questions posées par le candidat)',consigne:o.t2.s,text:o.chat.filter(m=>m.r==='me').map(m=>m.t).join('\n')||o.txt[2]||'',model:o.t2.m},{idx:3,label:'Tâche 3 – point de vue',consigne:o.t3,text:o.txt[3]||'',model:MO.t3[o.t3]}]}
const EOSTEPS_IRN=[{t:1,lab:'Exercice 1 · Entretien dirigé',sec:180,prep:0},{t:2,lab:'Exercice 2 · Obtenir des informations',sec:210,prep:0},{t:3,lab:'Exercice 3 · Donner son point de vue',sec:210,prep:0}];
const EOSTEPS_TCF=[{t:1,lab:'Tâche 1 · Entretien dirigé',sec:120,prep:0},{t:2,lab:'Tâche 2 · Préparation',sec:120,prep:1},{t:2,lab:'Tâche 2 · Interaction',sec:210,prep:0},{t:3,lab:'Tâche 3 · Point de vue',sec:270,prep:0}];
let dictOn=null,dictOffs=[];
function drawEO(s,exam,only){
  const o=s.eo,EOSTEPS=s.ver==='irn'?EOSTEPS_IRN:EOSTEPS_TCF;
  if(only)o.step=EOSTEPS.findIndex(x=>x.t===only&&!x.prep);
  const st=EOSTEPS[o.step];
  const cons=st.t===1?`L'examinateur vous pose des questions sur vous. Répondez à voix haute, en développant (information + détail + exemple).<ul>${o.t1.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`:st.t===2?`<div class="doc">${esc(o.t2.s)}</div>${st.prep?'Préparez vos questions (mots-clés seulement). L\'examinateur jouera : '+esc(o.t2.r)+'.':'Posez vos questions à l\'examinateur (Claude joue le rôle de '+esc(o.t2.r)+').'}`:`<div class="doc">${esc(o.t3)}</div>Donnez votre opinion de façon argumentée : position, deux arguments avec exemples, nuance, conclusion.`;
  const stepTimer=`<div class="row"><b>${esc(st.lab)}</b><span class="tag" id="stt">${fmt(st.sec)}</span></div>`;
  let body='';
  if(st.t===2&&!st.prep){body=`<div class="chat" id="chat">${o.chat.map(m=>`<p class="${m.r==='me'?'me':'ai'}">${esc(m.t)}</p>`).join('')||'<p class="ai">Bonjour, je vous écoute.</p>'}</div>
   <textarea id="eoin" data-k="2" style="min-height:90px" placeholder="Votre question (dictée ou clavier)…"></textarea>
   <div class="row" style="margin-top:8px"><button class="btn" id="mic" data-need-mic ${C.dict?'':'hidden'}>🎙 Parler</button><button class="btn ghost" id="send">Envoyer la question</button></div>
   `}
  else if(st.prep){body=`<textarea id="prepnotes" data-k="p" style="min-height:120px" placeholder="Vos mots-clés : horaires ? prix ? conditions ?…">${esc(o.txt.p||'')}</textarea>`}
  else{body=`<textarea id="eoin" data-k="${st.t}" placeholder="Votre réponse transcrite apparaît ici (vous pouvez aussi taper)…">${esc(o.txt[st.t]||'')}</textarea>
   <div class="row" style="margin-top:8px"><button class="btn" id="mic" data-need-mic ${C.dict?'':'hidden'}>🎙 Parler</button><button class="btn ghost" id="say">Écouter la question</button></div><p class="note" id="partial"></p>`}
  M().innerHTML=(exam?exbar(s):'')+`<div class="wrap qwrap">${stepTimer}<div style="margin:10px 0">${cons}</div>${body}
  <div class="row" style="margin-top:18px">${o.step<EOSTEPS.length-1&&!only?'<button class="btn" id="nextstep">Étape suivante</button>':''}${exam?(o.step===EOSTEPS.length-1?'<button class="btn" id="end">Terminer l\'oral</button>':''):`<button class="btn" id="corrige">${C.sample?'Faire évaluer par Claude':'Évaluer ma prestation'}</button>`}</div><div id="eores"></div></div>`;
  // minuteur d'étape
  clearInterval(s.stepTimer);let left=st.sec;s.stepTimer=setInterval(()=>{left--;const e=$('#stt');if(!e){clearInterval(s.stepTimer);return}e.textContent=fmt(left);if(left<=0){clearInterval(s.stepTimer);e.textContent='Temps écoulé';if(exam&&o.step<EOSTEPS.length-1){stopDict();o.step++;drawEO(s,exam)}}},1000);
  M().oninput=ev=>{const k=ev.target.dataset.k;if(k&&k!=='2')o.txt[k]=ev.target.value;if(k==='2')o.cur=ev.target.value};
  M().onclick=async ev=>{
    const t=ev.target;
    if(t.closest('#quit')){return modal('Abandonner l\'examen ?','Vos réponses ne seront pas enregistrées.',[['Continuer',null],['Abandonner',()=>{stopDict();clearInterval(s.stepTimer);stopExam();location.hash='#simulation';route()}]])}
    if(t.closest('#nextstep')){stopDict();o.step++;drawEO(s,exam);return}
    if(t.closest('#end')){stopDict();clearInterval(s.stepTimer);endSection(false);return}
    if(t.closest('#say')){const txt=st.t===1?o.t1.join(' … '):o.t3;C.tts?C.tts.speak(txt,{language:'fr'}).catch(()=>{}):playScript([['A',txt]]);return}
    if(t.closest('#mic')){toggleDict($('#eoin'),t.closest('#mic'),v=>{const k=$('#eoin')?.dataset.k;if(k==='2')o.cur=v;else if(k)o.txt[k]=v});return}
    if(t.closest('#send')){stopDict();const v=($('#eoin').value||'').trim();if(!v)return;o.chat.push({r:'me',t:v});$('#eoin').value='';o.cur='';drawChat(o);
      if(!C.sample&&window.AUTOEVAL){const rep=AUTOEVAL.reply(o.t2.s,v);setTimeout(()=>{o.chat.push({r:'ai',t:rep});drawChat(o);try{const u=new SpeechSynthesisUtterance(rep);u.lang='fr-FR';speechSynthesis.speak(u)}catch(e){}},600)}
      if(C.sample){try{const conv=o.chat.map(m=>(m.r==='me'?'Candidat : ':'Vous : ')+m.t).join('\n');const rep=await ask(`Tu joues le rôle de « ${o.t2.r} » dans un exercice d'interaction du TCF. Situation : ${o.t2.s}. Réponds à la dernière question du candidat en 1 à 3 phrases naturelles, en français courant, avec des informations concrètes et plausibles (prix, horaires…). Ne corrige pas le candidat. Conversation :\n${conv}\nTa réponse (texte seul) :`,false);o.chat.push({r:'ai',t:rep.trim()});drawChat(o);if(C.tts)C.tts.speak(rep,{language:'fr',voice:'rounded'}).catch(()=>{})}catch(e){}}
      return}
    if(t.closest('#corrige')){stopDict();const b=t.closest('#corrige');b.disabled=true;b.textContent='Évaluation en cours…';const parts=eoParts(s).filter((_,i)=>!only||i+1===only);
      try{const r=await correctEO(parts,s.ver);$('#eores').innerHTML='<div class="aibox">'+aiHTML(r)+'</div>';const n=Math.round(Number(r.note));if(isFinite(n))record({kind:'eo-t'+(only||'all'),name:'Entraînement EO'+(only?' tâche '+only:''),s:{eo:n}})}
      catch(e){$('#eores').innerHTML=`<p class="err">${esc(e.message||e.code||'Erreur')}</p>`}
      b.disabled=false;b.textContent='Évaluer à nouveau'}
  };
}
function drawChat(o){const c=$('#chat');if(!c)return;c.innerHTML=o.chat.map(m=>`<p class="${m.r==='me'?'me':'ai'}">${esc(m.t)}</p>`).join('');c.scrollTop=c.scrollHeight}
function stopDict(){if(dictOn){try{C.dict.stop()}catch(e){}dictOn=null}}
function toggleDict(ta,btn,save){
  if(!C.dict||!ta)return;
  if(dictOn){stopDict();btn.textContent='🎙 Parler';return}
  const base=ta.value?ta.value.trim()+' ':'';let acc=base;
  dictOn=true;btn.textContent='■ Arrêter';
  dictOffs.forEach(f=>{try{typeof f==='function'&&f()}catch(e){}});dictOffs=[];
  dictOffs.push(C.dict.onPartial(({text})=>{if(dictOn){ta.value=acc+text;const p=$('#partial');if(p)p.textContent='…'}}));
  dictOffs.push(C.dict.onFinal(({text})=>{if(dictOn){acc+=text+' ';ta.value=acc;save(acc)}}));
  dictOffs.push(C.dict.onState(({state})=>{if(state==='idle'){dictOn=null;const b=$('#mic');if(b)b.textContent='🎙 Parler';const p=$('#partial');if(p)p.textContent=''}}));
  C.dict.start().catch(e=>{dictOn=null;btn.textContent='🎙 Parler';if(e?.code==='not_granted')btn.hidden=true});
}

// ===================== ENTRAÎNEMENT =====================
let TR=null;
function entrainement(){
  TR=null;
  M().innerHTML=`<section class="pad"><div class="wrap">
 <h1>Entraînement libre</h1><p>Sans chronomètre, correction immédiate et explication après chaque question.</p>
 <h2 style="margin-top:26px">Questions à choix multiple</h2>
 <div class="row" style="margin:12px 0"><label>Épreuve <select id="tk"><option value="co">Compréhension orale</option><option value="ce">Compréhension écrite</option><option value="ms">Structures de la langue</option><option value="civ">Examen civique</option></select></label>
 <label>Niveau <select id="tl"><option value="">Tous (progressif)</option>${LV.map(l=>`<option>${l}</option>`).join('')}</select></label>
 <label>Nombre <select id="tn"><option>10</option><option>20</option><option>40</option></select></label>
 <button class="btn" id="go">Démarrer</button></div>
 <div class="aibox" data-need-ai ${C.sample?'':'hidden'}><b>Générer une nouvelle série avec Claude</b><p class="note">Claude rédige des questions inédites au format TCF pour l'épreuve et le niveau choisis ci-dessus. Elles sont ajoutées à votre banque (${extra.ce.length+extra.co.length+extra.ms.length} questions générées jusqu'ici).</p><button class="btn ghost" id="gen">Générer 5 questions</button> <span id="genst" class="note"></span></div>
 <h2 style="margin-top:30px">Expression écrite – TCF IRN (France)</h2><div class="grid">${[1,2,3].map(i=>`<div class="card"><h3>Exercice ${i}</h3><p class="meta">${['Décrire · 30 à 60 mots','Raconter · 40 à 90 mots','Donner son avis · 40 à 90 mots'][i-1]}</p><button class="btn ghost" data-ee="${i}" data-v="irn">Sujet au hasard</button></div>`).join('')}</div>
 <h2 style="margin-top:30px">Expression orale – TCF IRN (France)</h2><div class="grid">${[1,2,3].map(i=>`<div class="card"><h3>Exercice ${i}</h3><p class="meta">${['Entretien dirigé · 3 min','Obtenir des informations · 3 min 30','Point de vue · 3 min 30'][i-1]}</p><button class="btn ghost" data-eo="${i}" data-v="irn">Sujet au hasard</button></div>`).join('')}</div>
 <h2 style="margin-top:30px">Expression écrite – TCF tout public et Canada</h2><div class="grid">${[1,2,3].map(i=>`<div class="card"><h3>Tâche ${i}</h3><p class="meta">${['Message · 60 à 120 mots','Récit ou courrier · 120 à 150 mots','Article argumentatif · 120 à 180 mots'][i-1]}</p><button class="btn ghost" data-ee="${i}">Sujet au hasard</button></div>`).join('')}</div>
 <h2 style="margin-top:30px">Expression orale – TCF tout public et Canada</h2><div class="grid">${[1,2,3].map(i=>`<div class="card"><h3>Tâche ${i}</h3><p class="meta">${['Entretien dirigé · 2 min','Interaction avec Claude · 5 min 30','Point de vue · 4 min 30'][i-1]}</p><button class="btn ghost" data-eo="${i}">Sujet au hasard</button></div>`).join('')}</div>
 <h3 style="margin-top:30px">Banque des sujets d'expression orale (tâche 3)</h3><ul>${window.EO.t3.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
</div></section>`;
  M().oninput=null;
  M().onclick=async e=>{
    const t=e.target;
    if(t.closest('#go')){const k=$('#tk').value,l=$('#tl').value,n=+$('#tn').value;let pool=BANK[k].concat(extra[k]||[]);if(l&&k!=='civ')pool=pool.filter(q=>q.lvl===l);let items=shuffle(pool).slice(0,n);if(!l)items.sort((a,b)=>LV.indexOf(a.lvl)-LV.indexOf(b.lvl));if(!items.length)return;TR={k,items:items.map(prep),i:0,ans:{}};drawTR();return}
    if(t.closest('#gen'))return genQ(t.closest('#gen'));
    const ee=t.closest('[data-ee]');if(ee){const i=+ee.dataset.ee,ver=ee.dataset.v||'tcf';const s={kind:'ee',ver,ee:shuffle(ver==='irn'?window.EE_IRN:window.EE)[0],txt:{}};drawEE(s,false,i);return}
    const eo=t.closest('[data-eo]');if(eo){const i=+eo.dataset.eo;const s={kind:'eo',ver:eo.dataset.v||'tcf',eo:{t1:shuffle(window.EO.t1).slice(0,4),t2:shuffle(window.EO.t2)[0],t3:shuffle(window.EO.t3)[0],step:0,txt:{},chat:[]}};drawEO(s,false,i);return}
  };
}
function drawTR(){
  const q=TR.items[TR.i],sel=TR.ans[TR.i];
  M().innerHTML=`<div class="wrap qwrap"><div class="row"><b>${NAMES[TR.k]} · ${TR.i+1}/${TR.items.length}</b><a href="#entrainement" class="btn sm ghost" style="margin-left:auto">Quitter</a></div><div style="margin-top:12px">${qHTML(q,TR.i,sel,{reveal:sel!=null})}</div>
  <div class="row" style="margin-top:18px">${sel!=null?(TR.i<TR.items.length-1?'<button class="btn" id="nx">Question suivante</button>':'<button class="btn" id="fin">Voir le bilan</button>'):''}</div></div>`;
  M().onclick=e=>{const t=e.target;const o=t.closest('[data-opt]');if(o&&sel==null){TR.ans[TR.i]=+o.dataset.opt;stopAudio();drawTR();return}
    if(t.closest('[data-play]')&&!speaking)playScript(q.script);
    if(t.closest('#nx')){stopAudio();TR.i++;drawTR()}
    if(t.closest('#fin')){const r=scoreQCM(TR.items,TR.ans);if(TR.k==='civ'){record({kind:'tr-civ',name:'Entraînement examen civique',s:{},ok:r.ok,n:r.n});M().innerHTML=`<div class="wrap qwrap"><h2>Bilan : ${r.ok}/${r.n}</h2><p>${r.ok/r.n>=.8?'Au-dessus du seuil de réussite (80 %, soit 32/40 à l\'examen).':'En dessous du seuil de réussite de 80 % (32/40 à l\'examen).'}</p><a class="btn" href="#entrainement">Nouvelle série</a></div>`;M().onclick=null;return}record({kind:'tr-'+TR.k,name:'Entraînement '+NAMES[TR.k],s:{['tr_'+TR.k]:r.score},ok:r.ok,n:r.n});M().innerHTML=`<div class="wrap qwrap"><h2>Bilan : ${r.ok}/${r.n}</h2><p>Score estimé sur cette série : <b>${r.score}/699</b> (${cecrl699(r.score)}). Une série courte donne une indication moins fiable qu'un examen blanc complet.</p><div class="bars">${LV.filter(l=>r.by[l]).map(l=>`<div class="r"><span>${l}</span><span class="t"><i style="width:${Math.round(r.by[l][0]/r.by[l][1]*100)}%"></i></span><span>${r.by[l][0]}/${r.by[l][1]}</span></div>`).join('')}</div><a class="btn" href="#entrainement">Nouvelle série</a></div>`;M().onclick=null}
  };
}
async function genQ(b){
  const k=$('#tk').value,l=$('#tl').value||'B2',st=$('#genst');b.disabled=true;st.textContent='Rédaction en cours…';
  const spec=k==='co'?`"script": liste de répliques [["F" ou "H" ou "A", "texte"]] (F femme, H homme, A annonce), dialogue ou annonce radio de 2 à 5 répliques`:k==='ms'?`"phrase": une phrase avec un trou noté ___ testant un point de grammaire`:`"doc": un court document authentique (annonce, message, article, éditorial selon le niveau)`;
  try{
    const arr=await ask(`Rédige 5 questions originales de ${NAMES[k]} au format du TCF, niveau CECRL ${l}. Chaque question a 4 propositions et une seule bonne réponse, avec des leurres plausibles. Réponds uniquement en JSON : un tableau de 5 objets {${spec}, "question": "...", "bonne": "...", "leurres": ["...","...","..."], "explication": "..."}. Français correct, sujets variés de la vie au Canada et en France.`);
    if(!Array.isArray(arr))throw{message:'format inattendu'};
    let n=0;for(const x of arr){const opts=[x.bonne,...(x.leurres||[])].map(String);if(opts.length!==4||!x.bonne)continue;const id=k+'g'+Date.now()+n;
      if(k==='co'&&Array.isArray(x.script))extra.co.push({id,kind:'co',lvl:l,script:x.script.map(r=>[String(r[0]||'A'),String(r[1]||'')]),q:String(x.question||''),opts,exp:String(x.explication||'')});
      else if(k==='ms'&&x.phrase)extra.ms.push({id,kind:'ms',lvl:l,doc:'',q:String(x.phrase),opts,exp:String(x.explication||'')});
      else if(k==='ce'&&x.doc)extra.ce.push({id,kind:'ce',lvl:l,doc:String(x.doc),q:String(x.question||''),opts,exp:String(x.explication||'')});
      else continue;n++}
    saveExtra();st.textContent=`${n} question(s) ${l} ajoutée(s). Choisissez le niveau ${l} et démarrez.`;
  }catch(e){st.textContent='Échec : '+(e.message||e.code||'erreur')}
  b.disabled=false;
}

// ===================== COURS =====================
function cours(){
  const id=(location.hash.match(/^#cours-(.+)$/)||[])[1];
  const L=window.COURS,cur=L.find(c=>c.id===id)||L[0],cats=[...new Set(L.map(c=>c.cat))];
  M().innerHTML=`<section class="pad"><div class="wrap side">
  <aside><h1 style="font-size:32px">Cours</h1>${cats.map(c=>`<h5>${esc(c)}</h5><ul>${L.filter(x=>x.cat===c).map(x=>`<li><a href="#cours-${x.id}" class="${x===cur?'on':''}">${esc(x.t)}</a></li>`).join('')}</ul>`).join('')}</aside>
  <article class="lesson"><span class="tag">${esc(cur.lvl)}</span><h2 style="margin-top:8px">${esc(cur.t)}</h2>${cur.h}
  ${cur.q?`<h3 style="margin-top:28px">Vérifiez vos acquis</h3><div id="lq">${cur.q.map((q,i)=>`<div style="margin:14px 0" data-lq="${i}"></div>`).join('')}</div>`:''}
  <div class="row" style="margin-top:24px">${(()=>{const i=L.indexOf(cur);return (i>0?`<a class="btn ghost" href="#cours-${L[i-1].id}">← ${esc(L[i-1].t)}</a>`:'')+(i<L.length-1?`<a class="btn" href="#cours-${L[i+1].id}">${esc(L[i+1].t)} →</a>`:'')})()}</div>
  </article></div></section>`;
  if(cur.q){const qs=cur.q.map((q,i)=>prep({id:'l'+i,kind:'ms',lvl:'',doc:'',q:q[0],opts:q[1],exp:''})),sel={};
    const draw=i=>{const el=$(`[data-lq="${i}"]`),q=qs[i],s=sel[i];el.innerHTML=`<p><b>${esc(q.q)}</b></p><div class="opts">`+q.o.map((o,j)=>{let c='';if(s!=null){if(j===q.ans)c=' good';else if(j===s)c=' bad'}return `<button class="opt${c}" data-o="${i}:${j}" ${s!=null?'disabled':''}><b>${'ABCD'[j]}</b><span>${esc(o.t)}</span></button>`}).join('')+'</div>'};
    qs.forEach((_,i)=>draw(i));
    M().onclick=e=>{const b=e.target.closest('[data-o]');if(b){const[i,j]=b.dataset.o.split(':').map(Number);sel[i]=j;draw(i)}}}
  else M().onclick=null;
}

// ===================== PROGRÈS =====================
function progres(){
  const _ex=H.filter(h=>h.s&&(h.s.co!=null||h.s.ce!=null||h.s.ee!=null||h.s.eo!=null||h.s.ms!=null));
  const best=k=>{const v=H.map(h=>h.s?.[k]).filter(x=>x!=null);return v.length?Math.max(...v):null};
  const last={co:lastOf('co'),ce:lastOf('ce'),ee:lastOf('ee'),eo:lastOf('eo'),ms:lastOf('ms'),civ:lastOf('civ')};
  const row=(k,max)=>{const v=last[k];return `<div class="r"><span>${NAMES[k]}</span><span class="t"><i style="width:${v==null?0:Math.round(v/max*100)}%"></i></span><span>${v??'–'}${v!=null?'/'+max:''}</span></div>`};
  M().innerHTML=`<section class="pad"><div class="wrap">
  <h1>Mes progrès</h1>
  ${H.length?'':'<p>Aucun résultat pour l\'instant. Commencez par le <a href="#simulation">mini-test de positionnement</a>.</p>'}
  <div class="res">
   ${['co','ce'].map(k=>`<div><span>${NAMES[k]}</span><b>${last[k]??'–'}</b>${last[k]!=null?`/699 · ${cecrl699(last[k])}${GOAL==='ca'?' · NCLC '+nclc(k,last[k]):''}`:'pas encore de score'}<br><span class="note">Meilleur : ${best(k)??'–'}</span></div>`).join('')}
   ${['ee','eo'].map(k=>`<div><span>${NAMES[k]}</span><b>${last[k]??'–'}</b>${last[k]!=null?`/20 · ${cecrl20(last[k])}${GOAL==='ca'?' · NCLC '+nclc('p',last[k]):''}`:'pas encore de note'}<br><span class="note">Meilleur : ${best(k)??'–'}</span></div>`).join('')}
  </div>
  <h2>Objectif : ${esc(GOALS[GOAL].n)} (${GOALS[GOAL].l})</h2>
  <div class="bars">${['co','ce','ee','eo'].map(k=>{const v=last[k],lv=v==null?null:lvOf(k,v),ok=lv&&lvIdx(lv)>=lvIdx(GOALS[GOAL].l);return `<div class="r"><span>${NAMES[k]}</span><span class="t"><i style="width:${lv?Math.max(4,Math.min(100,(lvIdx(lv)+1)/(lvIdx(GOALS[GOAL].l)+1)*100)):0}%;background:${ok?'var(--ok)':'var(--blue)'}"></i></span><span>${lv?esc(lv)+(ok?' ✓':''):'–'}</span></div>`}).join('')}</div>
  ${last.civ!=null?`<p>Dernier examen civique blanc : <b>${last.civ}/40</b> ${last.civ>=32?'(réussi)':'(il faut 32)'}</p>`:'<p>Examen civique : pas encore passé. <a href="#simulation">Faire un examen civique blanc</a></p>'}
  <h2>Dernier score par épreuve</h2><div class="bars">${row('co',699)}${row('ce',699)}${row('ms',699)}${row('ee',20)}${row('eo',20)}</div>
  <p class="note" ${GOAL==='ca'?'':'hidden'}>Objectif courant pour Entrée express : NCLC 7, soit CO ≥ 458, CE ≥ 453, EE et EO ≥ 10/20. Correspondances publiées par Immigration Canada ; les scores de cette plateforme sont des estimations.</p>
  <h2 style="margin-top:28px">Historique</h2>
  <div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Activité</th><th>Résultats</th></tr></thead><tbody>
  ${H.slice().reverse().map(h=>`<tr><td>${esc(h.date)}</td><td>${esc(h.name)}</td><td>${Object.entries(h.s||{}).map(([k,v])=>esc((NAMES[k.replace('tr_','')]||k)+' : '+v+(k==='ee'||k==='eo'?'/20':k==='civ'?'/40':'/699'))).join(' · ')}${h.n?` (${esc(h.ok)}/${esc(h.n)})`:''}</td></tr>`).join('')||'<tr><td colspan="3">—</td></tr>'}
  </tbody></table></div>
  ${H.length?`<div class="row" style="margin-top:14px"><button class="btn sm" id="ppdf" data-need-dl ${C.dl?'':'hidden'}>Télécharger mon bilan PDF</button><span class="note" id="ppst"></span></div>`:''}
  ${H.length?'<button class="btn ghost sm" id="clr" style="margin-top:14px">Effacer l\'historique de ce navigateur</button>':''}
  <p class="note">${C.db?'Vos résultats sont aussi sauvegardés dans votre compte et visibles par vous seul.':'Résultats conservés dans ce navigateur.'}</p>
  </div></section>`;
  M().onclick=e=>{if(e.target.closest('#ppdf'))progressPDF();if(e.target.closest('#clr'))modal('Effacer l\'historique ?','Les résultats enregistrés dans ce navigateur seront supprimés.',[['Annuler',null],['Effacer',()=>{H=[];saveLocal();progres()}]])};
}

// ===================== RESSOURCES =====================
function ressources(){
  M().innerHTML=`<section class="pad"><div class="wrap">
  <h1>Ressources</h1><p>Les meilleures ressources gratuites pour compléter votre préparation, et ce que chacune apporte.</p>
  <div class="grid" style="margin-top:18px">${window.RES.map(r=>`<div class="card"><h3>${esc(r.n)}</h3><p>${esc(r.d)}</p><a class="btn ghost sm" href="${esc(r.u)}" target="_blank" rel="noopener">Ouvrir</a></div>`).join('')}</div>
  <h2 style="margin-top:30px">Ce qui existe déjà, et ce que cette plateforme ajoute</h2>
  <div class="scroll"><table class="stack"><thead><tr><th>Outil</th><th>Points forts</th><th>Limites</th></tr></thead><tbody>
  <tr><td>Service-public.fr / ministère de l'Intérieur</td><td>Règles officielles 2026 (niveaux A2, B1, B2, examen civique), listes de questions civiques</td><td>Pas d'entraînement linguistique</td></tr>
  <tr><td>TV5MONDE</td><td>Simulateur gratuit de 80 questions (CO, CE, structures), séries de 40 questions, appli hors ligne</td><td>Pas d'expression écrite ni orale, pas de format TCF Canada 39+39</td></tr>
  <tr><td>France Éducation International</td><td>Source officielle, exemples de sujets</td><td>Très peu d'exercices</td></tr>
  <tr><td>RFI Savoirs</td><td>Sujets de CO corrigés</td><td>CO uniquement</td></tr>
  <tr><td>GlobalExam, TCFPASS, PrepMyFuture</td><td>Examens blancs complets, banques importantes, parfois correction IA de l'écrit</td><td>Payants, oral peu évalué</td></tr>
  <tr><td><b>Prépa TCF (ici)</b></td><td>4 épreuves au format officiel, cours reliés aux tâches, autocorrection de l'écrit et de l'oral avec modèles de réponses B2, interlocuteur simulé pour la tâche 2, scores CECRL + NCLC</td><td>Banque de départ plus petite (complétée par la génération de questions)</td></tr>
  </tbody></table></div>
  <p style="margin-top:16px"><a href="https://claude.ai/artifact/QsS4Bg2wcgf2UwqXwEKLoj" target="_blank" rel="noopener">Lire l'étude complète de l'existant →</a></p>
  </div></section>`;
  M().onclick=null;
}

// ===================== modal =====================
function modal(t,txt,btns){
  const m=$('#modal');m.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><div><h3>${esc(t)}</h3><p>${esc(txt)}</p><div class="row" style="margin-top:14px;justify-content:flex-end">${btns.map((b,i)=>`<button class="btn ${i===0?'ghost':''}" data-m="${i}">${esc(b[0])}</button>`).join('')}</div></div></div>`;
  m.onclick=e=>{const b=e.target.closest('[data-m]');if(b){m.innerHTML='';const f=btns[+b.dataset.m][1];f&&f()}else if(e.target.classList.contains('modal'))m.innerHTML=''};
  m.querySelector('[data-m="1"]')?.focus();
}

window.__t={examData,progressPDF,get EX(){return EX},C};
route();
}

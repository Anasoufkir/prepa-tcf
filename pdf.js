// Génération des rapports PDF (jsPDF). Expose window.TCFPDF.
{
const clean=s=>String(s??'').replace(/[✓✔]/g,'OK').replace(/[✗✘]/g,'X').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/→/g,'->').replace(/[“”]/g,'"').replace(/…/g,'...').replace(/[–—]/g,'-').replace(/ /g,' ').replace(/[^\x00-\xFF€œŒ’‘«»•]/g,'');
function Doc(){
  const J=window.jspdf&&window.jspdf.jsPDF;if(!J)throw{message:"La bibliothèque PDF n'a pas pu se charger."};
  const d=new J({unit:'mm',format:'a4'});const W=210,M=16,CW=W-2*M;let y=M;
  const BLUE=[31,63,209],RED=[228,0,43],INK=[17,19,24],MUT=[90,95,110];
  const need=h=>{if(y+h>287){d.addPage();y=M;foot()}};
  const foot=()=>{d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(...MUT);d.text('Prépa TCF - rapport d\'entraînement. Scores estimés, non officiels.',M,292)};
  const text=(t,{size=10,bold=false,color=INK,gap=1.5,indent=0}={})=>{d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(size);d.setTextColor(...color);const lines=d.splitTextToSize(clean(t),CW-indent);const lh=size*0.42;for(const l of lines){need(lh);d.text(l,M+indent,y+lh*0.8);y+=lh}y+=gap};
  const h1=t=>{need(14);d.setFillColor(...BLUE);d.rect(0,y-4,W,14,'F');d.setFont('helvetica','bold');d.setFontSize(16);d.setTextColor(255,255,255);d.text(clean(t),M,y+5);y+=14};
  const h2=t=>{y+=3;need(10);d.setDrawColor(...BLUE);d.setLineWidth(0.6);d.line(M,y,M+CW,y);y+=2;text(t,{size:13,bold:true,color:BLUE,gap:2})};
  const h3=t=>{need(8);text(t,{size:11,bold:true,gap:1})};
  const bullet=t=>text('• '+clean(t),{indent:3});
  const bar=(label,frac,val)=>{need(7);d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(...INK);d.text(clean(label),M,y+3.5);const x=M+55,w=CW-80;d.setFillColor(230,232,240);d.rect(x,y+0.5,w,4,'F');d.setFillColor(...(frac>=0.6?BLUE:RED));d.rect(x,y+0.5,Math.max(0.5,w*frac),4,'F');d.text(clean(val),x+w+3,y+3.5);y+=7};
  const kv=(rows)=>{for(const [a,b,ok] of rows){need(7);d.setFont('helvetica','bold');d.setFontSize(10);d.setTextColor(...INK);d.text(clean(a),M,y+4);d.setFont('helvetica','normal');d.setTextColor(...(ok===false?RED:ok===true?[15,122,61]:INK));const l=d.splitTextToSize(clean(b),CW-62);d.text(l,M+62,y+4);y+=Math.max(6,l.length*4.3+1.5)}y+=2};
  foot();
  return {d,text,h1,h2,h3,bullet,bar,kv,get y(){return y},set y(v){y=v},need};
}
function ai(P,r){
  if(!r||typeof r!=='object'){P.text('Correction automatique indisponible pour cette production.',{color:[90,95,110]});return}
  const n=Number(r.note);P.text(`Note estimée : ${isFinite(n)?n:'?'} / 20`,{size:11,bold:true});
  if(Array.isArray(r.criteres)&&r.criteres.length){P.h3('Critères');r.criteres.forEach(c=>P.bullet(`${c.nom} (${c.note}) : ${c.commentaire}`))}
  if(Array.isArray(r.erreurs)&&r.erreurs.length){P.h3('Erreurs à corriger');r.erreurs.forEach(e=>P.bullet(`« ${e.extrait} » -> « ${e.correction} » : ${e.explication}`))}
  if(Array.isArray(r.points_forts)&&r.points_forts.length){P.h3('Points forts');r.points_forts.forEach(P.bullet)}
  if(Array.isArray(r.conseils)&&r.conseils.length){P.h3('Pour progresser');r.conseils.forEach(P.bullet)}
  if(r.methode==='auto'){P.text('Autocorrection sans IA : note estimée par analyse automatique. Comparez avec les modèles.',{color:[90,95,110]});if(Array.isArray(r.modeles))r.modeles.forEach(m=>{P.h3(m.label);P.text(m.text,{indent:3})})}
  else if(r.version_amelioree){P.h3('Version améliorée');P.text(r.version_amelioree,{indent:3})}
  if(Array.isArray(r.grille)&&r.grille.length){P.h3('Grille d\'autoévaluation (à cocher)');r.grille.forEach(g=>P.bullet('[  ] '+g))}
}
window.TCFPDF={
 exam(D){
  const P=Doc();
  P.h1('Rapport d\'examen blanc - Prépa TCF');
  P.text(`${D.name}`,{size:12,bold:true});
  P.text(`Date : ${D.date}    Objectif : ${D.goal}`,{color:[90,95,110],gap:3});
  P.h2('Résultats');
  P.kv(D.scores.map(s=>[s.label,s.value,s.ok]));
  if(D.verdict)P.text(D.verdict,{bold:true,color:D.verdictOk?[15,122,61]:[228,0,43],gap:3});
  if(D.bars.length){P.h2(D.civ?'Réussite par thème':'Réussite par niveau');D.bars.forEach(b=>P.bar(b.label,b.ok/b.n,`${b.ok}/${b.n}`))}
  if(D.priorities.length){P.h2('Vos priorités de révision');D.priorities.forEach(P.bullet)}
  for(const p of D.prods){
    P.h2(p.title);
    for(const part of p.parts){P.h3(part.label);P.text('Consigne : '+part.consigne,{color:[90,95,110],size:9});P.text(part.text?part.text:'(aucune réponse)',{indent:3});if(part.words!=null)P.text(`${part.words} mots`,{size:8,color:[90,95,110]})}
    P.h3('Correction');ai(P,p.ai);
  }
  if(D.wrong.length){P.h2(`Points à corriger : ${D.wrong.length} réponse(s) fausse(s) ou sans réponse`);
    D.wrong.forEach((w,i)=>{P.h3(`${i+1}. ${w.sec} - question ${w.n} (${w.lvl})`);if(w.doc)P.text(w.doc,{size:9,indent:3,color:[90,95,110]});P.text(w.q,{bold:true});P.text(`Votre réponse : ${w.yours}`,{color:[228,0,43],gap:0.5});P.text(`Bonne réponse : ${w.good}`,{color:[15,122,61],gap:0.5});if(w.exp)P.text('Explication : '+w.exp,{gap:2})})}
  else if(D.total)P.text('Aucune erreur sur les questions à choix multiple. Bravo !',{bold:true});
  P.h2('Prochaines étapes');D.next.forEach(P.bullet);
  return P.d;
 },
 progress(D){
  const P=Doc();P.h1('Bilan de progression - Prépa TCF');
  P.text(`Édité le ${D.date}    Objectif : ${D.goal}`,{color:[90,95,110],gap:3});
  P.h2('Dernier niveau par épreuve');P.kv(D.rows.map(r=>[r.label,r.value,r.ok]));
  if(D.civ)P.text(D.civ,{gap:3});
  P.h2('Historique');D.hist.forEach(h=>P.bullet(h));
  P.h2('Conseils');D.next.forEach(P.bullet);
  return P.d;
 }
};
}

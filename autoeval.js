// Autocorrection sans IA de l'expression écrite et orale.
// Analyse automatique (longueur, consigne, connecteurs, structures, lexique, erreurs fréquentes),
// note estimée sur 20 selon la grille du TCF, modèles de réponses et grille d'autoévaluation.
// Le résultat a la même forme que la correction par IA, il s'affiche et s'imprime de la même façon.
(function () {
  const norm = (t) => String(t || "").replace(/[’ʼ]/g, "'").replace(/\u00a0/g, " ");
  const low = (t) => norm(t).toLowerCase();
  const countWords = (t) => (norm(t).trim().match(/\S+/g) || []).length;
  const tokens = (t) => low(t).match(/[a-zàâäéèêëîïôöùûüçœæ]+/g) || [];
  const uniq = (a) => [...new Set(a)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r1 = (x) => Math.round(x * 2) / 2;

  // ---------- Connecteurs par niveau ----------
  const CONN = {
    A2: ["et", "mais", "parce que", "alors", "puis", "après", "ensuite", "d'abord", "enfin", "aussi", "ou", "quand"],
    B1: ["donc", "pourtant", "cependant", "par exemple", "en effet", "car", "comme", "d'une part", "d'autre part", "en plus", "finalement", "par contre", "ainsi", "grâce à", "à cause de", "pour conclure", "premièrement", "deuxièmement", "surtout", "même si", "pendant que", "c'est pourquoi"],
    B2: ["néanmoins", "toutefois", "en revanche", "bien que", "afin que", "afin de", "dans la mesure où", "par conséquent", "tandis que", "alors que", "en outre", "de plus", "d'ailleurs", "autrement dit", "en conclusion", "certes", "or", "en somme", "à condition que", "à condition de", "puisque", "si bien que", "au contraire", "d'un côté", "d'un autre côté", "par ailleurs", "en définitive", "malgré", "étant donné", "c'est la raison pour laquelle", "non seulement"],
    C1: ["quoique", "en dépit de", "force est de constater", "il n'en demeure pas moins", "dès lors", "a fortiori", "de surcroît", "en l'occurrence", "nonobstant", "il va sans dire", "aussi bien que", "pour autant"],
  };
  function connectors(t) {
    const s = " " + low(t).replace(/[^a-zàâäéèêëîïôöùûüçœæ' ]+/g, " ").replace(/\s+/g, " ") + " ";
    const found = {};
    for (const [lv, list] of Object.entries(CONN)) for (const c of list) if (s.includes(" " + c + " ")) found[c] = lv;
    return found;
  }

  // ---------- Structures grammaticales ----------
  const STRUCT = [
    ["passé composé", /\b(ai|as|a|avons|avez|ont|suis|es|est|sommes|êtes|sont)\s+(\w+\s+)?\w+(é|ée|és|ées|i|is|ie|it|u|ue|us|ert|ait)\b/],
    ["imparfait", /\b\w{2,}(ais|ait|aient|ions|iez)\b/],
    ["futur", /\b\w{3,}(rai|ras|ra|rons|rez|ront)\b/],
    ["conditionnel", /\b\w{3,}(rais|rait|rions|riez|raient)\b/],
    ["subjonctif", /\bque\s+(je|tu|il|elle|on|nous|vous|ils|elles|l'on)\s+(sois|soit|soyons|soyez|soient|aie|aies|ait|ayons|ayez|aient|puisse|puisses|puissions|puissent|fasse|fasses|fassent|aille|ailles|aillent|sache|saches|sachent|veuille|veuillent|prenne|prennent|vienne|viennent|devienne|dise|disent|parte|partent|finisse|finissent)\b/],
    ["pronoms relatifs (qui, que, dont, où)", /\b(dont|lequel|laquelle|lesquels|auquel|duquel)\b|\b\w+\s+(qui|où)\s+\w+/],
    ["gérondif", /\ben\s+\w{3,}ant\b/],
    ["voix passive", /\b(est|sont|a été|ont été|était|étaient|sera|seront)\s+\w+(é|ée|és|ées|is|ise|ises|it|ite|u|ue|us)\s+par\b/],
    ["négation variée (ne… jamais, plus, rien, personne)", /\bn(e|')\s*\w+\s+(jamais|plus|rien|personne|aucun|aucune|guère)\b/],
    ["comparatif / superlatif", /\b(plus|moins|aussi)\s+\w+\s+que\b|\b(le|la|les)\s+(plus|moins|meilleur|meilleure|meilleurs|pire)\b|\bmeilleur/],
    ["hypothèse avec si", /\bsi\s+(j'|je|tu|il|elle|on|nous|vous|ils|elles)\s*\w+(ais|ait|ions|iez|aient)\b/],
    ["pronoms y / en", /\b(j'|je|tu|il|elle|on|nous|vous|ils|elles)\s+(y|en)\s+\w+|\b(j'y|j'en|n'y|n'en|s'y|s'en)\b/],
  ];
  function structures(t) { const s = low(t); return STRUCT.filter(([, re]) => re.test(s)).map(([n]) => n); }

  // ---------- Erreurs fréquentes ----------
  // [motif, correction, explication, oral (true = vérifiable aussi à l'oral)]
  const ERR = [
    [/\bsi j'aurais\b/, "si j'avais", "Après « si » d'hypothèse, on n'emploie jamais le conditionnel : si + imparfait, puis conditionnel.", 1],
    [/\bsi (je|tu|il|elle|on|nous|vous|ils|elles) (serais|serait|aurais|aurait|pourrais|pourrait|voudrais|voudrait|ferais|ferait|irais|irait)\b/, "si + imparfait", "Après « si », pas de conditionnel : « si je pouvais, je viendrais ».", 1],
    [/\bmalgré que\b/, "bien que", "« Malgré que » est fautif ; dites « bien que » + subjonctif ou « malgré » + nom.", 1],
    [/\bpallier à\b/, "pallier (un problème)", "« Pallier » se construit sans « à ».", 1],
    [/\bau jour d'aujourd'hui\b/, "aujourd'hui", "Pléonasme à éviter.", 1],
    [/\b(se rappeler|me rappelle|te rappelles|se rappelle|nous rappelons|vous rappelez) de\b/, "se rappeler quelque chose", "On dit « je me rappelle cette journée » ou « je me souviens de cette journée ».", 1],
    [/\bj'ai (allé|venu|parti|arrivé|resté|tombé|né|entré|sorti|monté|descendu|mort|devenu|retourné|rentré)\b/, "je suis allé(e)…", "Ces verbes de mouvement se conjuguent avec « être » au passé composé.", 1],
    [/\b(il|elle|on) a (allé|venu|parti|arrivé|resté|tombé|né|entré|sorti|devenu|rentré)\b/, "il est allé…", "Ces verbes se conjuguent avec « être » au passé composé.", 1],
    [/\bnous avons (allés|allé|venus|partis|arrivés|restés|rentrés)\b/, "nous sommes allés…", "Ces verbes se conjuguent avec « être » au passé composé.", 1],
    [/\b(suis|es|est|sommes|êtes|sont|ai|as|avons|avez|ont) (aller|manger|parler|arriver|rester|tomber|entrer|visiter|acheter|regarder|travailler|jouer|commencer|terminer|trouver|demander|donner|passer|rentrer|monter|retourner|préparer|décider|habiter|aimer|écouter|rencontrer|chercher|appeler|marcher|voyager|déménager)\b/, "participe passé en -é (allé, mangé…)", "Après l'auxiliaire, on emploie le participe passé (j'ai mangé, je suis allé), pas l'infinitif.", 1],
    [/\b(jai|cetait|cest|jetais|jaime|daccord|aujourdhui|jespere|quil|jhabite|jai|lecole|lami)\b/, "apostrophe : j'ai, c'était, c'est…", "L'élision s'écrit avec une apostrophe.", 0],
    [/\bje suis été\b/, "j'ai été", "« Être » se conjugue avec « avoir » au passé composé.", 1],
    [/\bvous (faisez|disez)\b/, "vous faites / vous dites", "Formes irrégulières : vous faites, vous dites.", 1],
    [/\b(ils|elles) (croivent|voyent|sontent|ont pas)\b/, "ils croient / ils voient / ils n'ont pas", "Conjugaison irrégulière (ou négation incomplète).", 1],
    [/\bbeaucoup des\b/, "beaucoup de", "Après une quantité (beaucoup, peu, trop), on emploie « de ».", 1],
    [/\b(plus mieux|plus meilleur|plus bon|plus bonne)\b/, "mieux / meilleur", "« Mieux » et « meilleur » sont déjà des comparatifs.", 1],
    [/\ben (maroc|canada|portugal|japon|sénégal|liban|brésil|mexique|danemark|cameroun|congo|niger)\b/, "au Maroc, au Canada…", "Devant un pays masculin, on dit « au ».", 1],
    [/\bau (france|belgique|tunisie|algérie|espagne|italie|chine|turquie|suisse|allemagne|angleterre|syrie)\b/, "en France, en Tunisie…", "Devant un pays féminin, on dit « en ».", 1],
    [/\b(aller|vais|vas|va|allons|allez|vont|suis allé|suis allée) au (médecin|dentiste|coiffeur|boulanger)\b/, "chez le médecin…", "On va « chez » une personne, « à » un lieu.", 1],
    [/\btout les\b/, "tous les", "« Tous » s'accorde au masculin pluriel.", 0],
    [/\bchaque (jours|semaines|mois|ans|années|personnes|fois)\b/, "chaque + singulier", "« Chaque » est toujours suivi du singulier.", 1],
    [/\bles gens (est|a|fait|va|peut|veut|doit)\b/, "les gens sont / ont…", "« Les gens » est un pluriel.", 1],
    [/\bquelque soit\b/, "quel que soit", "« Quel que soit » s'écrit en deux mots et s'accorde.", 0],
    [/\bcomme même\b/, "quand même", "L'expression correcte est « quand même ».", 1],
    [/\ben faite\b/, "en fait", "On écrit « en fait ».", 0],
    [/\bparce-que\b|\bparceque\b/, "parce que", "« Parce que » s'écrit en deux mots, sans trait d'union.", 0],
    [/\bbiensur\b|\bbien sure\b|\bbien sur\b/, "bien sûr", "Avec un accent circonflexe : bien sûr.", 0],
    [/\bparmis\b/, "parmi", "« Parmi » ne prend jamais de « s ».", 0],
    [/\bmalgrès\b/, "malgré", "« Malgré » ne prend pas de « s ».", 0],
    [/\bsa va\b/, "ça va", "« Ça » (cela) prend une cédille et un accent.", 0],
    [/\bc'est a dire\b/, "c'est-à-dire", "Avec traits d'union et accent.", 0],
    [/\b(language)\b/, "langage / langue", "En français : « langage » ou « langue ».", 0],
    [/\b(appartment|apartement)\b/, "appartement", "Orthographe : appartement.", 0],
    [/\b(environement|enviromment|environnment)\b/, "environnement", "Orthographe : environnement (deux n).", 0],
    [/\b(developement|dévelopement)\b/, "développement", "Orthographe : développement.", 0],
    [/\b(baucoup|beacoup|beaucoups)\b/, "beaucoup", "Orthographe : beaucoup.", 0],
    [/\b(example)\b/, "exemple", "Orthographe française : exemple.", 0],
    [/\b(connection)\b/, "connexion", "Orthographe française : connexion.", 0],
    [/\b(addresse|adress)\b/, "adresse", "Orthographe française : adresse (un seul d).", 0],
    [/\b(responsabilitée|qualitée|libertée|santée|sociétée|villee)\b/, "-té", "Les noms en -té ne prennent pas de « e » final (sauf exceptions).", 0],
    [/\b(personellement|personnelement)\b/, "personnellement", "Orthographe : personnellement.", 0],
    [/\b(definitivement)\b/, "définitivement / finalement", "Attention aux accents (définitivement) ; pour conclure, préférez « finalement ».", 0],
    [/\bil faut que (je|tu|il|elle|on|nous|vous|ils|elles) (suis|es|est|sommes|êtes|sont|ai|as|avons|avez|ont|peux|peut|pouvons|pouvez|peuvent|fais|fait|faisons|faites|font|vais|vas|va|allons|allez|vont)\b/, "il faut que + subjonctif", "Après « il faut que », le verbe est au subjonctif (que je sois, que j'aie, que je puisse, que je fasse, que j'aille).", 1],
    [/\bbien que (je|tu|il|elle|on|nous|vous|ils|elles) (suis|es|est|sommes|êtes|sont|ai|as|a|avons|avez|ont)\b/, "bien que + subjonctif", "Après « bien que », le verbe est au subjonctif.", 1],
    [/\bje (veux|voudrais|souhaite) que (je|tu|il|elle|on|nous|vous|ils|elles) (est|sont|a|ont|va|vont|fait|font|peut|peuvent)\b/, "vouloir que + subjonctif", "Après « vouloir que / souhaiter que », le verbe est au subjonctif.", 1],
  ];
  // Mots fréquents écrits sans leurs accents.
  const ACC = { tres: "très", etait: "était", etaient: "étaient", deja: "déjà", apres: "après", premiere: "première", ecole: "école", frere: "frère", mere: "mère", pere: "père", probleme: "problème", francais: "français", francaise: "française", etre: "être", meme: "même", ville: null, deuxieme: "deuxième", derniere: "dernière", eleves: "élèves", eleve: "élève", etude: "étude", etudes: "études", etudiant: "étudiant", societe: "société", sante: "santé", liberte: "liberté", securite: "sécurité", activites: "activités", activite: "activité", reseaux: "réseaux", interessant: "intéressant", telephone: "téléphone", ecrans: "écrans", ecran: "écran", prefere: "préfère", preferer: "préférer", general: "général", tete: "tête", fete: "fête", foret: "forêt", hopital: "hôpital", cote: "côté", age: "âge", agees: "âgées", agee: "âgée", ete: null, deux: null, numerique: "numérique", developpement: "développement", economique: "économique", reussir: "réussir", reussite: "réussite", necessaire: "nécessaire", desole: "désolé", desolee: "désolée", merite: "mérite", veritable: "véritable", periode: "période", resultat: "résultat", resultats: "résultats", equipe: "équipe", equilibre: "équilibre", experience: "expérience", difference: "différence", different: "différent", differente: "différente", celebre: "célèbre", regle: "règle", regles: "règles", tranquillite: "tranquillité", habitue: "habitué", quartie: "quartier", tot: "tôt", plutot: "plutôt", bientot: "bientôt", aussitot: "aussitôt", deplacement: "déplacement", vehicule: "véhicule", reponse: "réponse", repondre: "répondre", region: "région", systeme: "système", theme: "thème", idee: "idée", idees: "idées", journee: "journée", annee: "année", annees: "années", soiree: "soirée", entree: "entrée", arrivee: "arrivée", preparer: "préparer", decouvrir: "découvrir", decouvert: "découvert", ecrire: "écrire", ecrit: "écrit", etranger: "étranger", etrangers: "étrangers", eviter: "éviter", evenement: "événement", reflechir: "réfléchir", selon: null };

  function findErrors(text, oral) {
    const s = " " + low(text) + " ", out = [];
    for (const [re, cor, exp, or] of ERR) {
      if (oral && !or) continue;
      const m = s.match(re);
      if (m) out.push({ extrait: m[0].trim(), correction: cor, explication: exp });
    }
    if (!oral) {
      const seen = new Set();
      for (const w of tokens(text)) {
        const c = ACC[w];
        if (c && !seen.has(w)) { seen.add(w); out.push({ extrait: w, correction: c, explication: "Accent oublié : en français, les accents font partie de l'orthographe." }); }
      }
      const t = norm(text).trim();
      const sents = t.split(/(?<=[.!?…])\s+/).filter(Boolean);
      const noCap = sents.slice(1).filter((x) => /^[a-zàâéèêîôûç]/.test(x));
      if (noCap.length) out.push({ extrait: noCap[0].slice(0, 30) + "…", correction: "Majuscule en début de phrase", explication: "Chaque phrase commence par une majuscule." });
      if (t.length > 40 && !/[.!?…]/.test(t)) out.push({ extrait: t.slice(0, 30) + "…", correction: "Ponctuez vos phrases", explication: "Un texte sans point est difficile à lire : découpez-le en phrases courtes." });
      const sms = low(t).match(/\b(bcp|stp|svp|pk|pcq|jsp|mdr|tkt|cc|slt|dsl|ya|chui|jsuis|kan|koi|ke)\b/);
      if (sms) out.push({ extrait: sms[0], correction: "écrivez le mot en entier", explication: "Les abréviations de SMS sont à proscrire à l'examen." });
    }
    return out;
  }

  // ---------- Lexique ----------
  const STOP = new Set("le la les un une des de du et à au aux en dans pour par sur avec sans ce cet cette ces mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs je tu il elle on nous vous ils elles me te se lui y ne pas plus que qui quoi dont où est sont a ont être avoir fait faire très bien aussi mais ou donc car si comme tout tous toute toutes c'est il y".split(" "));
  function lexicon(text) {
    const tk = tokens(text);
    const W = 40;
    let mattr;
    if (tk.length <= W) mattr = tk.length ? uniq(tk).length / tk.length : 0;
    else { let sum = 0, n = 0; for (let i = 0; i + W <= tk.length; i += 5) { sum += uniq(tk.slice(i, i + W)).length / W; n++; } mattr = sum / n; }
    const content = tk.filter((w) => w.length > 3 && !STOP.has(w));
    const freq = {}; content.forEach((w) => (freq[w] = (freq[w] || 0) + 1));
    const lim = tk.length > 120 ? 4 : 3;
    const reps = Object.entries(freq).filter(([, n]) => n >= lim).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} (${n} fois)`);
    const longw = tk.filter((w) => w.length >= 9).length / Math.max(1, tk.length);
    return { mattr, reps, longw, n: tk.length };
  }
  const FAM = /\b(truc|trucs|bosser|boulot|bouquin|mec|nana|kiffer|kiffe|ouf|flic|fric|bagnole|super cool|ouais|bah|ben|genre)\b/;

  // ---------- Type de tâche ----------
  function taskType(consigne) {
    const c = low(consigne);
    if (/avis|pensez|pour ou contre|point de vue|opinion|qu'en pensez|vaut-il mieux|faut-il|devraient|est-il/.test(c)) return "avis";
    if (/racont|récit/.test(c)) return "recit";
    if (/annonce|affiche/.test(c)) return "annonce";
    if (/message|courriel|lettre|courrier|écrivez-lui|répondez-lui|écrivez un/.test(c)) return "message";
    return "description";
  }
  const formal = (c) => /maire|service client|professeur|directeur|objets trouvés|agence|mairie|madame|monsieur|responsable|collègues/.test(low(c));

  function taskChecks(type, text, consigne, canadaT3) {
    const s = low(text), ok = [], miss = [];
    const has = (re) => re.test(s);
    if (type === "message") {
      (has(/\b(bonjour|bonsoir|cher|chère|chers|salut|coucou|madame|monsieur)\b/) ? ok : miss).push("formule d'appel (Bonjour, Cher…, Madame…)");
      (has(/(cordialement|bises|bisous|à bientôt|amicalement|bien à vous|salutations|je t'embrasse|je vous embrasse|amitiés|à samedi|à très vite|à plus tard|merci d'avance|en vous remerciant|bonne journée|bonne soirée)/) ? ok : miss).push("formule de congé (Cordialement, À bientôt…)");
    }
    if (type === "recit") {
      (has(STRUCT[0][1]) ? ok : miss).push("passé composé pour les actions");
      (has(STRUCT[1][1]) ? ok : miss).push("imparfait pour le décor et les sentiments");
      (has(/\b(d'abord|ensuite|puis|après|enfin|finalement|le lendemain|ce jour-là|soudain|tout à coup|au début|à la fin)\b/) ? ok : miss).push("marqueurs chronologiques (d'abord, ensuite, enfin…)");
    }
    if (type === "avis") {
      (has(/(je pense|à mon avis|selon moi|je trouve|il me semble|je suis pour|je suis contre|je crois|d'après moi|personnellement|pour ma part|je considère|je suis favorable|je ne suis pas d'accord|je suis d'accord|à mon sens|je suis plutôt)/) ? ok : miss).push("opinion clairement exprimée (à mon avis, je pense que…)");
      (has(/\b(par exemple|comme|notamment|ainsi|prenons|c'est le cas)\b/) ? ok : miss).push("exemple concret");
      (has(/(en conclusion|pour conclure|finalement|en somme|bref|donc|en définitive|en résumé|c'est pourquoi)/) ? ok : miss).push("conclusion");
      (has(/(cependant|mais|pourtant|en revanche|toutefois|néanmoins|certes|par contre|d'un autre côté|au contraire)/) ? ok : miss).push("nuance ou argument opposé");
    }
    if (canadaT3) (has(/(premier|second|deuxième|document|selon|d'après|pour l'un|l'autre|d'un côté|au contraire|tandis que|alors que)/) ? ok : miss).push("présentation des deux documents (partie 1)");
    if (type === "annonce") (has(/\d/) ? ok : miss).push("informations précises (date, numéro, prix…)");
    if (formal(consigne) && /\b(tu|toi|ton|ta|tes)\b/.test(s) && !/tutoy/.test(low(consigne))) miss.push("registre : vouvoyez votre destinataire");
    return { ok, miss };
  }

  // ---------- Notation d'un texte écrit ----------
  function scoreText(t, lim, ver, idx) {
    const text = norm(t.text || "").trim(), n = countWords(text);
    const [a, b] = lim;
    const type = taskType(t.consigne || ""), canadaT3 = ver !== "irn" && idx === 3;
    if (!n) return { n, empty: true, note: 0, c: { tache: 0, coh: 0, lex: 0, gram: 0 }, ok: [], miss: ["texte vide"], errs: [], conns: {}, structs: [], lx: { mattr: 0, reps: [], longw: 0 }, type, a, b };
    const chk = taskChecks(type, text, t.consigne || "", canadaT3);
    const conns = connectors(text), structs = structures(text), errs = findErrors(text, false), lx = lexicon(text);
    // Réalisation de la tâche
    let tache = n < a * 0.5 ? 1 : n < a ? 2.5 : n <= b * 1.1 ? 4 : 3;
    tache += chk.ok.length && !chk.miss.length ? 1 : -0.5 * chk.miss.length;
    // Cohérence et cohésion
    const nc = Object.keys(conns).length, target = Math.max(3, n / 18);
    let coh = 1 + 3 * Math.min(1, nc / target);
    const adv = Object.values(conns).filter((lv) => lv === "B2" || lv === "C1").length;
    coh += adv >= 2 ? 1 : adv === 1 ? 0.5 : 0;
    const sents = text.split(/[.!?…]+/).map((x) => x.trim()).filter(Boolean);
    const avg = n / Math.max(1, sents.length);
    if (avg > 32 || sents.length < 2) coh -= 1;
    if (n > 110 && !/\n/.test(text)) coh -= 0.5;
    // Lexique
    let lex = lx.mattr < 0.55 ? 1 : lx.mattr < 0.63 ? 2 : lx.mattr < 0.7 ? 3 : lx.mattr < 0.78 ? 4 : 4.5;
    if (lx.longw > 0.12) lex += 0.5;
    if (lx.n < 45) lex = Math.min(lex, 3); else if (lx.n < 70) lex = Math.min(lex, 4);
    lex -= Math.min(1, errs.filter((e) => /Accent|apostrophe|Orthographe/.test(e.explication + e.correction)).length * 0.25);
    lex -= Math.min(1.5, lx.reps.length * 0.5);
    if (FAM.test(low(text)) && formal(t.consigne || "")) lex -= 1;
    // Morphosyntaxe
    const ns = structs.length;
    let gram = ns <= 1 ? 1.5 : ns === 2 ? 2.5 : ns === 3 ? 3 : ns <= 5 ? 3.5 : 4.5;
    gram -= Math.min(2.5, errs.length * 0.5);
    const c = { tache: r1(clamp(tache, 0, 5)), coh: r1(clamp(coh, 0, 5)), lex: r1(clamp(lex, 0, 5)), gram: r1(clamp(gram, 0, 5)) };
    let note = c.tache + c.coh + c.lex + c.gram;
    if (n < a * 0.75) note = Math.min(note, 5); else if (n < a) note = Math.min(note, 9);
    // Plafond selon la complexité : sans indices de niveau avancé, la note ne peut pas atteindre B2-C1.
    const COMPLEX = ["subjonctif", "hypothèse avec si", "conditionnel", "gérondif", "voix passive"];
    const tier = (adv >= 1 ? 1 : 0) + (structs.some((x) => COMPLEX.includes(x)) ? 1 : 0) + (lx.longw > 0.06 ? 1 : 0) + (n >= (a + b) / 2 ? 1 : 0) + (adv >= 2 ? 1 : 0);
    note = Math.min(note, [7, 9, 11, 13, 15, 16][tier]);
    note = Math.min(note, 16); // au-delà, seule une correction humaine peut attester le niveau C1-C2
    return { n, note: Math.round(note), c, ok: chk.ok, miss: chk.miss, errs, conns, structs, lx, type, a, b };
  }

  const LIM = { 1: [60, 120], 2: [120, 150], 3: [120, 180] }, LIMI = { 1: [30, 60], 2: [40, 90], 3: [40, 90] };
  const WEIGHT = { tcf: [0.25, 0.35, 0.4], irn: [0.3, 0.35, 0.35] };

  function grilleEE(ver) {
    return [
      "J'ai respecté le nombre de mots de chaque " + (ver === "irn" ? "exercice" : "tâche") + ".",
      "J'ai répondu à toutes les parties de la consigne (destinataire, informations demandées, opinion…).",
      "Mon registre est adapté : tutoiement avec un ami, vouvoiement et formules de politesse avec une institution.",
      "Mon texte est organisé : introduction, paragraphes, conclusion, connecteurs variés.",
      "J'ai utilisé plusieurs temps (présent, passé composé, imparfait, futur, conditionnel) sans erreur d'auxiliaire.",
      "J'ai relu les accords (sujet-verbe, masculin-féminin, singulier-pluriel) et les accents.",
      "J'ai évité de répéter les mêmes mots et utilisé des synonymes.",
      ver === "irn" ? "Pour la naturalisation (B2) : j'ai nuancé mon avis (certes… mais, bien que + subjonctif) et donné des exemples." : "Tâche 3 : j'ai reformulé les deux documents sans les recopier, puis donné un avis argumenté et nuancé.",
    ];
  }

  function ee(tasks, ver) {
    const irn = ver === "irn", L = irn ? LIMI : LIM, T = irn ? "Exercice" : "Tâche";
    const res = tasks.map((t, i) => {
      const idx = Number(String(t.label).match(/\d/)?.[0]) || i + 1;
      return { t, idx, r: scoreText(t, L[idx], ver, idx) };
    });
    const W = WEIGHT[irn ? "irn" : "tcf"];
    let wsum = 0, nsum = 0;
    res.forEach(({ idx, r }) => { const w = tasks.length === 1 ? 1 : W[idx - 1] || 1 / 3; wsum += w; nsum += w * r.note; });
    const note = Math.round(nsum / wsum);
    const avg = (k) => r1(res.reduce((s, x) => s + x.r.c[k], 0) / res.length);
    const per = (fn) => res.map(({ idx, r }) => `${T} ${idx} : ${fn(r)}`).join(" ");
    const criteres = [
      { nom: "Réalisation de la tâche", note: avg("tache") + "/5", commentaire: per((r) => r.empty ? "texte vide." : `${r.n} mots (attendu ${r.a} à ${r.b})${r.n < r.a ? ", trop court" : r.n > r.b * 1.1 ? ", trop long" : ""}${r.miss.length ? " ; à ajouter : " + r.miss.join(", ") : " ; consigne bien couverte"}.`) },
      { nom: "Cohérence et cohésion", note: avg("coh") + "/5", commentaire: per((r) => { const k = Object.keys(r.conns); return k.length ? `${k.length} connecteurs (${k.slice(0, 6).join(", ")}).` : "aucun connecteur logique repéré."; }) },
      { nom: "Lexique", note: avg("lex") + "/5", commentaire: per((r) => `variété ${Math.round(r.lx.mattr * 100)} %${r.lx.reps.length ? ", répétitions : " + r.lx.reps.slice(0, 3).join(", ") : ""}.`) },
      { nom: "Grammaire", note: avg("gram") + "/5", commentaire: per((r) => `${r.structs.length ? "structures : " + r.structs.slice(0, 5).join(", ") : "phrases très simples"}${r.errs.length ? " ; " + r.errs.length + " erreur(s) repérée(s)" : ""}.`) },
    ];
    if (irn) criteres.push({ nom: "Niveau B2 (naturalisation)", note: note >= 10 ? "atteint ?" : "pas encore", commentaire: note >= 10 ? "L'analyse automatique situe votre texte autour de B2 : confirmez avec la grille d'autoévaluation et le modèle." : "Visez des textes plus longs, mieux reliés et plus nuancés pour atteindre B2." });
    const erreurs = res.flatMap(({ r }) => r.errs).slice(0, 12);
    const points = [];
    res.forEach(({ idx, r }) => {
      if (r.empty) return;
      if (r.n >= r.a && r.n <= r.b * 1.1) points.push(`${T} ${idx} : longueur respectée.`);
      const adv = Object.entries(r.conns).filter(([, lv]) => lv === "B2" || lv === "C1").map(([c]) => c);
      if (adv.length) points.push(`${T} ${idx} : connecteurs de niveau avancé (${adv.slice(0, 3).join(", ")}).`);
      if (r.structs.includes("subjonctif") || r.structs.includes("hypothèse avec si")) points.push(`${T} ${idx} : structures complexes (${r.structs.filter((s) => s === "subjonctif" || s === "hypothèse avec si").join(", ")}).`);
    });
    const conseils = [];
    res.forEach(({ idx, r }) => {
      if (r.empty) { conseils.push(`${T} ${idx} : écrivez toujours quelque chose, même court ; une copie vide vaut 0.`); return; }
      if (r.n < r.a) conseils.push(`${T} ${idx} : ajoutez au moins ${r.a - r.n} mots ; sous le minimum, la note est plafonnée.`);
      if (r.n > r.b * 1.1) conseils.push(`${T} ${idx} : supprimez ${r.n - r.b} mots ; au-delà du maximum, on vous pénalise.`);
      r.miss.forEach((m) => conseils.push(`${T} ${idx} : pensez à ${m}.`));
      if (Object.keys(r.conns).length < 3) conseils.push(`${T} ${idx} : reliez vos idées avec des connecteurs (d'abord, ensuite, cependant, c'est pourquoi, en conclusion).`);
      if (r.structs.length < 3) conseils.push(`${T} ${idx} : variez les structures (relatives avec qui/que/dont, conditionnel, subjonctif après « il faut que »).`);
    });
    if (erreurs.length) conseils.push("Relisez-vous en fin d'épreuve : accents, accords et auxiliaires être/avoir.");
    const weakest = res.slice().sort((x, y) => x.r.note - y.r.note)[0];
    const model = (x) => x.t.model ? (typeof x.t.model === "string" ? x.t.model : "") : "";
    const modeles = res.filter((x) => model(x)).map((x) => ({ label: `${T} ${x.idx} - modèle de réponse (niveau B2)`, text: model(x) }));
    return {
      methode: "auto",
      note,
      criteres,
      erreurs,
      points_forts: points.slice(0, 6),
      conseils: uniq(conseils).slice(0, 8),
      version_amelioree: weakest && model(weakest) ? `${T} ${weakest.idx} (votre ${T.toLowerCase()} la plus faible) - modèle :\n${model(weakest)}` : "",
      modeles,
      grille: grilleEE(ver),
    };
  }

  // ---------- Expression orale (à partir de la transcription) ----------
  function questionsOf(text) {
    const lines = norm(text).split(/\n|(?<=\?)/).map((x) => x.trim()).filter(Boolean);
    const isQ = (l) => /\?$/.test(l) || /^(est-ce|quel|quelle|quels|quelles|combien|comment|où|quand|pourquoi|qu'est-ce|pourriez|pouvez|puis-je|peut-on|faut-il|y a-t-il|avez-vous|est-il|je voudrais savoir|j'aimerais savoir|dites-moi|tu |as-tu|est-ce que)/i.test(l) || /\b\w+-(vous|tu|il|elle|on|ils|elles)\b/i.test(l);
    return lines.filter(isQ);
  }
  function eo(parts, ver) {
    const irn = ver === "irn";
    const SEC = irn ? { 1: 180, 2: 210, 3: 210 } : { 1: 120, 2: 210, 3: 270 };
    const T = irn ? "Exercice" : "Tâche";
    const rows = parts.map((p, i) => {
      const idx = p.idx || Number(String(p.label).match(/\d/)?.[0]) || i + 1;
      const text = norm(p.text || "").trim(), n = countWords(text);
      const errs = findErrors(text, true), conns = connectors(text), structs = structures(text), lx = lexicon(text);
      const expected = Math.round(SEC[idx] * (idx === 2 ? 0.45 : 0.85)); // mots attendus pour un discours fluide (B2)
      let tache, info, miss = [];
      if (!n) { tache = 0; info = "rien n'a été enregistré"; }
      else if (idx === 2) {
        const qs = questionsOf(text), nq = qs.length;
        tache = nq >= 6 ? 4.5 : nq >= 4 ? 3.5 : nq >= 2 ? 2.5 : 1.5;
        const forms = uniq(qs.map((q) => /^est-ce/i.test(q) ? "est-ce que" : /\b\w+-(vous|tu|il|elle|on)\b/i.test(q) ? "inversion" : /^(quel|quelle|combien|comment|où|quand|pourquoi)/i.test(q) ? "mot interrogatif" : /^(je voudrais|j'aimerais|pourriez|pouvez)/i.test(q) ? "formule polie" : "intonation"));
        if (forms.length >= 3) tache += 0.5;
        const c = low(p.consigne || "");
        if (/tutoy/.test(c)) { if (/\bvous\b/.test(low(text))) miss.push("tutoyez votre ami(e)"); }
        else if (!/(bonjour|s'il vous plaît|merci|je voudrais|j'aimerais|excusez)/.test(low(text))) miss.push("formules de politesse (Bonjour, s'il vous plaît, merci)");
        tache -= 0.5 * miss.length;
        info = `${nq} question(s) posée(s), formes : ${forms.join(", ") || "aucune"}`;
      } else {
        const ratio = n / expected;
        tache = ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.8 ? 3 : 4;
        if (idx === 3) {
          const chk = taskChecks("avis", text, p.consigne || "", false);
          miss = chk.miss; tache += chk.miss.length ? -0.5 * chk.miss.length + 0.5 : 1;
        } else if (n >= 25) tache += 0.5;
        info = `${n} mots transcrits (un discours fluide de niveau B2 en compte environ ${expected})`;
      }
      const nc = Object.keys(conns).length;
      let coh = idx === 2 ? 2.5 + Math.min(2, nc * 0.5) : 1 + 3 * Math.min(1, nc / Math.max(3, n / 25)) + (Object.values(conns).some((lv) => lv === "B2" || lv === "C1") ? 0.5 : 0);
      let lex = lx.mattr < 0.5 ? 1.5 : lx.mattr < 0.6 ? 2.5 : lx.mattr < 0.7 ? 3.5 : 4.5;
      lex -= Math.min(1, lx.reps.length * 0.5);
      let gram = structs.length <= 1 ? 1.5 : structs.length === 2 ? 2.5 : structs.length <= 4 ? 3.5 : 4.5;
      gram -= Math.min(2, errs.length * 0.5);
      if (!n) coh = lex = gram = 0;
      const c = { tache: r1(clamp(tache, 0, 5)), coh: r1(clamp(coh, 0, 5)), lex: r1(clamp(lex, 0, 5)), gram: r1(clamp(gram, 0, 5)) };
      let note = c.tache + c.coh + c.lex + c.gram;
      if (n && idx !== 2 && n < expected * 0.3) note = Math.min(note, 5);
      if (idx === 2) { const nq = questionsOf(text).length; note = Math.min(note, nq < 4 ? 7 : nq < 6 ? 10 : 14); }
      if (idx !== 2) { const adv = Object.values(conns).filter((lv) => lv === "B2" || lv === "C1").length; const tier = (adv >= 1 ? 1 : 0) + (structs.some((x) => ["subjonctif", "hypothèse avec si", "conditionnel", "gérondif"].includes(x)) ? 1 : 0) + (n >= expected * 0.6 ? 1 : 0) + (lx.longw > 0.05 ? 1 : 0); note = Math.min(note, [7, 9, 11, 13, 16][tier]); }
      return { p, idx, n, note: Math.min(16, Math.round(note)), c, info, miss, errs, conns, structs, lx };
    });
    const note = Math.round(rows.reduce((s, r) => s + r.note, 0) / Math.max(1, rows.length));
    const avg = (k) => r1(rows.reduce((s, x) => s + x.c[k], 0) / rows.length);
    const per = (fn) => rows.map((r) => `${T} ${r.idx} : ${fn(r)}`).join(" ");
    const criteres = [
      { nom: "Réalisation de la tâche", note: avg("tache") + "/5", commentaire: per((r) => r.info + (r.miss.length ? " ; à ajouter : " + r.miss.join(", ") : "") + ".") },
      { nom: "Cohérence et enchaînement", note: avg("coh") + "/5", commentaire: per((r) => { const k = Object.keys(r.conns); return k.length ? `connecteurs : ${k.slice(0, 5).join(", ")}.` : "pas de connecteur repéré."; }) },
      { nom: "Lexique", note: avg("lex") + "/5", commentaire: per((r) => `variété ${Math.round(r.lx.mattr * 100)} %${r.lx.reps.length ? ", répétitions : " + r.lx.reps.slice(0, 2).join(", ") : ""}.`) },
      { nom: "Grammaire", note: avg("gram") + "/5", commentaire: per((r) => (r.structs.length ? r.structs.slice(0, 4).join(", ") : "phrases simples") + (r.errs.length ? ` ; ${r.errs.length} erreur(s)` : "") + ".") },
      { nom: "Prononciation et aisance", note: "à vous", commentaire: "Non mesurable automatiquement : réécoutez-vous (enregistrez-vous avec votre téléphone) et vérifiez le débit, les liaisons et les sons [y]/[u], [e]/[ɛ], les nasales." },
    ];
    if (irn) criteres.push({ nom: "Niveau B2 (naturalisation)", note: note >= 10 ? "atteint ?" : "pas encore", commentaire: note >= 10 ? "Votre discours semble proche de B2 : confirmez avec la grille." : "Parlez plus longtemps, avec des arguments, des exemples et des connecteurs variés." });
    const conseils = [];
    rows.forEach((r) => {
      if (!r.n) conseils.push(`${T} ${r.idx} : parlez jusqu'au bout du temps imparti ; le silence est la pire stratégie.`);
      else if (r.idx !== 2 && r.n < r.info.match(/environ (\d+)/)?.[1] * 0.6) conseils.push(`${T} ${r.idx} : développez davantage (exemples, détails, anecdotes) pour remplir le temps.`);
      if (r.idx === 2 && questionsOf(r.p.text || "").length < 6) conseils.push(`${T} ${r.idx} : préparez 6 à 8 questions couvrant tous les points de la consigne et variez les formes (est-ce que, inversion, quel/combien).`);
      r.miss.forEach((m) => conseils.push(`${T} ${r.idx} : pensez à ${m}.`));
    });
    conseils.push("Entraînez-vous avec un chronomètre et enregistrez-vous pour travailler l'aisance.");
    const mdl = (r) => (Array.isArray(r.p.model) ? r.p.model.map((q) => "- " + q).join("\n") : r.p.model || "");
    const modeles = rows.filter((r) => mdl(r)).map((r) => ({ label: `${T} ${r.idx} - ${r.idx === 2 ? "questions modèles" : "réponse modèle (niveau B2)"}`, text: mdl(r) }));
    const weakest = rows.slice().sort((a, b) => a.note - b.note)[0];
    return {
      methode: "auto",
      note,
      criteres,
      erreurs: rows.flatMap((r) => r.errs).slice(0, 10),
      points_forts: rows.filter((r) => r.c.tache >= 4).map((r) => `${T} ${r.idx} : tâche bien réalisée.`).concat(rows.filter((r) => r.structs.length >= 4).map((r) => `${T} ${r.idx} : grammaire variée.`)).slice(0, 5),
      conseils: uniq(conseils).slice(0, 7),
      version_amelioree: weakest && mdl(weakest) ? `${T} ${weakest.idx} - modèle :\n${mdl(weakest)}` : "",
      modeles,
      grille: [
        "J'ai parlé pendant tout le temps prévu, sans longs silences.",
        "Entretien : je me suis présenté(e) avec des détails (famille, travail, projets, loisirs).",
        "Interaction : j'ai posé au moins 6 questions, sur tous les points de la consigne, avec des formes variées.",
        "J'ai adapté le registre : vouvoiement et politesse avec un professionnel, tutoiement avec un ami.",
        "Point de vue : j'ai annoncé mon avis, donné 2 ou 3 arguments avec des exemples, nuancé, puis conclu.",
        "J'ai utilisé des connecteurs (d'abord, ensuite, cependant, c'est pourquoi, en conclusion).",
        "Ma prononciation est claire : liaisons, voyelles nasales, débit régulier.",
      ],
    };
  }

  // ---------- Interlocuteur simulé (tâche 2, sans IA) ----------
  const REP = [
    [/(prix|coût|coûte|combien ça|tarif|cher|payer|frais|montant|loyer)/, ["Le tarif normal est de 35 euros par mois, et il y a 20 % de réduction pour les étudiants et les demandeurs d'emploi.", "Ça dépend de la formule : comptez entre 120 et 180 euros, tout compris.", "C'est 750 euros par mois, plus 60 euros de charges."]],
    [/(horaire|heure|ouvert|quand|jour|jours|week-end|soir|matin)/, ["Nous sommes ouverts du lundi au samedi, de 9 heures à 19 heures, et le dimanche matin.", "Les séances ont lieu le mardi et le jeudi soir, de 18 h 30 à 20 heures.", "C'est possible dès la semaine prochaine, le matin ou en fin d'après-midi."]],
    [/(document|papier|dossier|inscri|pièce|justificatif|certificat|démarche)/, ["Il faut une pièce d'identité, un justificatif de domicile de moins de trois mois et une photo.", "Vous remplissez un formulaire sur place ; un certificat médical est obligatoire.", "Apportez votre dossier complet, et nous vous répondrons sous une semaine."]],
    [/(durée|combien de temps|longtemps|semaines|mois)/, ["La formation dure trois mois, à raison d'une séance par semaine.", "Comptez environ deux semaines de délai."]],
    [/(annul|rembours|changer d'avis|empêchement)/, ["L'annulation est gratuite jusqu'à quinze jours avant ; ensuite, nous gardons 30 % du prix.", "Vous pouvez annuler, mais il faut nous prévenir par écrit."]],
    [/(matériel|équipement|apporter|tenue|ingrédients|fourni)/, ["Nous fournissons l'essentiel ; prévoyez simplement une tenue adaptée.", "Tout est fourni sur place, vous n'avez rien à apporter."]],
    [/(assurance|franchise|caution)/, ["L'assurance de base est incluse, avec une franchise de 800 euros. Vous pouvez la réduire pour 15 euros par jour.", "Nous demandons une caution de 500 euros, rendue à la fin."]],
    [/(visite|visiter|voir|essai|essayer|rencontrer)/, ["Bien sûr ! Vous pouvez passer mardi ou jeudi en fin d'après-midi.", "Oui, la première séance d'essai est gratuite."]],
    [/(niveau|débutant|âge|catégorie|expérience)/, ["Nous avons trois niveaux : débutant, intermédiaire et avancé. Un petit test permet de vous orienter.", "Les groupes sont formés par âge et par niveau."]],
    [/(où|adresse|quartier|transport|loin|accès|parking)/, ["C'est dans le centre, à deux minutes de l'arrêt de tramway, et il y a un parking juste à côté.", "Le quartier est calme et bien desservi par le bus 12."]],
    [/(surface|étage|chambre|pièces|ascenseur|balcon)/, ["L'appartement fait 45 mètres carrés, au troisième étage avec ascenseur.", "Il y a deux pièces, une cuisine équipée et un petit balcon."]],
    [/(repas|cantine|manger|hébergement|hôtel|logement)/, ["Les repas sont compris le matin et le soir, et l'hôtel est un trois-étoiles en centre-ville.", "La cantine coûte 4 euros par repas, avec un tarif réduit selon vos revenus."]],
  ];
  const REP_TU = [
    [/(combien de temps|resté|durée)/, "Je suis resté deux semaines, c'était trop court !"],
    [/(ville|visité|où)/, "J'ai visité Montréal et la ville de Québec, et j'ai fait une excursion à Tadoussac pour voir les baleines."],
    [/(surpris|étonné|différent)/, "Ce qui m'a surpris, c'est la gentillesse des gens et la taille des paysages."],
    [/(accent|compris|langue|parler)/, "Au début, l'accent n'était pas facile, mais après quelques jours, je comprenais presque tout !"],
    [/(manger|nourriture|poutine|plat|cuisine)/, "Oui, j'ai goûté la poutine : des frites avec du fromage et de la sauce. C'est très bon, mais très lourd !"],
    [/(saison|quand|période|conseill)/, "Je te conseille l'automne, pour les couleurs des arbres. L'hiver est magnifique, mais très froid."],
    [/(prix|cher|coût|budget)/, "C'était un peu cher, surtout le logement, mais les transports sont pratiques."],
  ];
  let k = 0;
  function reply(situation, question) {
    const q = low(question), s = low(situation);
    if (/tutoy|ami\(e\)|ton ami/.test(s)) {
      for (const [re, ans] of REP_TU) if (re.test(q)) return ans;
      return "Oh, c'était vraiment génial ! Je te raconterai tout en détail avec les photos.";
    }
    for (const [re, list] of REP) if (re.test(q)) return list[k++ % list.length];
    return /\?/.test(q) || q.length > 8 ? "Bonne question. En général, oui ; je vous donnerai une brochure avec tous les détails." : "Je vous écoute, quelle est votre question ?";
  }

  window.AUTOEVAL = { ee, eo, reply, analyze: (t) => ({ words: countWords(t), conns: connectors(t), structs: structures(t), errs: findErrors(t, false), lex: lexicon(t) }) };
})();

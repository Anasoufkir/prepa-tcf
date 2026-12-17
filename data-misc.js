// Maîtrise des structures de la langue (TCF tout public). Format : [niveau, phrase, [bonne, leurres...], explication]
window.MS = [
["A1","Nous ___ français depuis deux ans.",["apprenons","apprend","apprenez","apprendre"],"Sujet « nous » → terminaison -ons."],
["A1","J'habite ___ Canada.",["au","en","à","dans"],"« au » devant un pays masculin commençant par une consonne."],
["A1","Elle a ___ yeux bleus.",["les","la","le","du"],"Pluriel → « les »."],
["A2","Hier, nous ___ au cinéma.",["sommes allés","avons allé","allons","irons"],"« aller » se conjugue avec « être » au passé composé."],
["A2","Tu connais Marc ? Oui, je ___ connais bien.",["le","lui","la","leur"],"COD masculin singulier → « le »."],
["A2","C'est le livre ___ je t'ai parlé.",["dont","que","qui","où"],"« parler de » → « dont »."],
["A2","Il fait ___ froid qu'on reste à la maison.",["si","tant","aussi","beaucoup"],"« si + adjectif + que » exprime la conséquence."],
["B1","Il faut que tu ___ ce dossier avant vendredi.",["finisses","finis","finiras","finir"],"« Il faut que » + subjonctif."],
["B1","Si j'avais le temps, je ___ plus souvent.",["voyagerais","voyagerai","voyageais","voyage"],"Si + imparfait → conditionnel présent."],
["B1","Je pense à mes vacances : j'___ pense tous les jours.",["y","en","le","lui"],"« penser à quelque chose » → « y »."],
["B1","Des pommes ? J'___ ai acheté un kilo.",["en","y","les","leur"],"Quantité → « en »."],
["B1","Quand je suis arrivé, le film ___ déjà commencé.",["avait","a","aura","aurait"],"Antériorité dans le passé → plus-que-parfait."],
["B1","C'est ___ lequel tu travailles ?",["le projet sur","le projet dont","le projet que","le projet où"],"« travailler sur » → « sur lequel »."],
["B2","Bien qu'il ___ malade, il est venu travailler.",["soit","est","était","sera"],"« Bien que » + subjonctif."],
["B2","Les lettres qu'elle a ___ sont arrivées hier.",["écrites","écrit","écrite","écrits"],"Accord du participe avec le COD placé avant (« qu' » = les lettres, féminin pluriel)."],
["B2","Il m'a dit qu'il ___ le lendemain.",["viendrait","viendra","vient","venait"],"Discours rapporté au passé : futur → conditionnel."],
["B2","C'est ___ lisant beaucoup qu'on enrichit son vocabulaire.",["en","à","par","pour"],"Gérondif : « en » + participe présent."],
["B2","Le projet a été validé ___ la direction.",["par","de","pour","avec"],"Complément d'agent du passif : « par »."],
["C1","Si j'avais su, je ne ___ pas venu.",["serais","serai","suis","étais"],"Si + plus-que-parfait → conditionnel passé (« serais venu »)."],
["C1","Quelles que ___ vos raisons, la décision est prise.",["soient","sont","seront","soit"],"« Quelles que » + subjonctif, accordé avec « raisons »."],
["C1","Il est parti sans que personne ne s'en ___ compte.",["rende","rend","rendait","rendra"],"« sans que » + subjonctif."],
["C1","Les efforts qu'il a ___ fournir ont été récompensés.",["dû","dus","due","dues"],"Participe de « devoir » suivi d'un infinitif : invariable."],
["C2","Pour peu qu'on ___ attention, on remarque les nuances.",["fasse","fait","fera","faisait"],"« Pour peu que » + subjonctif."],
["C2","Elle s'est ___ les mains avant de passer à table.",["lavé","lavée","lavés","lavées"],"COD « les mains » placé après : pas d'accord."]
];

// Expression écrite : séries de 3 tâches (Canada / tout public)
window.EE = [
{t1:"Vous venez d'emménager dans un nouveau quartier. Écrivez un message à vos voisins pour vous présenter et les inviter à prendre un verre chez vous samedi (date, heure, lieu). (60 à 120 mots)",
 t2:"Vous avez participé à une journée de bénévolat dans votre ville. Rédigez un article pour le blog de l'association : racontez la journée, décrivez les activités et donnez vos impressions. (120 à 150 mots)",
 t3:{theme:"Le télétravail",d1:"Document 1 : « Le télétravail a changé ma vie : plus de transports, plus de temps pour ma famille, et je suis bien plus concentré chez moi qu'en open space. » (Marc, développeur)",d2:"Document 2 : « Travailler de chez soi isole. On perd les échanges informels qui font naître les idées, et la frontière entre vie privée et travail disparaît. » (Nadia, responsable RH)"}},
{t1:"Vous avez perdu votre chat. Rédigez une annonce à afficher dans votre immeuble : décrivez l'animal, dites où et quand il a disparu et comment vous joindre. (60 à 120 mots)",
 t2:"Un ami étranger veut venir passer une semaine dans votre ville. Écrivez-lui un courriel : proposez-lui un programme et donnez-lui des conseils pratiques en les justifiant. (120 à 150 mots)",
 t3:{theme:"Les réseaux sociaux chez les adolescents",d1:"Document 1 : « Les réseaux sociaux permettent aux jeunes de garder le lien avec leurs amis, de s'exprimer et de découvrir le monde. Les interdire serait absurde. »",d2:"Document 2 : « Comparaison permanente, cyberharcèlement, troubles du sommeil : les réseaux sociaux nuisent gravement à la santé mentale des adolescents. Il faut une majorité numérique à 16 ans. »"}},
{t1:"Vous ne pouvez pas aller au rendez-vous fixé avec votre professeur de français. Écrivez-lui un courriel pour vous excuser, expliquer pourquoi et proposer une autre date. (60 à 120 mots)",
 t2:"Vous avez assisté à un festival (musique, cinéma, gastronomie…). Rédigez un article pour le journal de votre quartier pour raconter l'événement et donner votre avis. (120 à 150 mots)",
 t3:{theme:"La voiture en ville",d1:"Document 1 : « Bannir les voitures des centres-villes, c'est rendre l'air respirable et l'espace public aux piétons. Les villes qui l'ont fait ne reviendraient pas en arrière. »",d2:"Document 2 : « Pour les artisans, les personnes âgées ou les habitants des banlieues mal desservies, la voiture reste indispensable. Interdire, c'est exclure. »"}},
{t1:"Vous organisez une sortie au musée pour vos collègues. Écrivez un message pour donner les informations (date, prix, rendez-vous) et demander une réponse. (60 à 120 mots)",
 t2:"Vous avez changé de métier récemment. Écrivez une lettre à un ami pour lui raconter ce changement, expliquer vos raisons et décrire votre nouvelle vie. (120 à 150 mots)",
 t3:{theme:"Apprendre une langue en ligne",d1:"Document 1 : « Grâce aux applications, on apprend une langue gratuitement, à son rythme, n'importe où. C'est une révolution pour l'éducation. »",d2:"Document 2 : « Aucune application ne remplace un vrai professeur et des échanges humains. On apprend du vocabulaire, mais on ne devient jamais capable de converser. »"}},
{t1:"Vous avez acheté un appareil en ligne et vous l'avez reçu endommagé. Écrivez un message au service client pour décrire le problème et demander une solution. (60 à 120 mots)",
 t2:"Vous avez fait un voyage qui vous a marqué. Écrivez un récit pour un forum de voyageurs : racontez ce qui s'est passé et ce que vous avez appris. (120 à 150 mots)",
 t3:{theme:"La semaine de quatre jours",d1:"Document 1 : « Travailler quatre jours, c'est être plus reposé, plus motivé et donc plus productif. Les entreprises qui l'ont testé constatent moins d'absences. »",d2:"Document 2 : « Concentrer 35 heures sur quatre jours épuise les salariés et complique l'organisation des services ouverts au public. Ce n'est pas une solution universelle. »"}},
{t1:"Votre ami(e) fête son anniversaire mais vous êtes en voyage. Écrivez-lui un message pour le/la féliciter, vous excuser et proposer de se voir à votre retour. (60 à 120 mots)",
 t2:"Votre quartier a ouvert un jardin partagé. Écrivez un courrier au maire pour décrire le projet, raconter son effet sur les habitants et demander son soutien. (120 à 150 mots)",
 t3:{theme:"Les écrans à l'école",d1:"Document 1 : « Les tablettes rendent les cours plus vivants et préparent les élèves au monde numérique dans lequel ils vivront. »",d2:"Document 2 : « Les élèves lisent moins bien sur écran et se dispersent. Les pays pionniers du tout-numérique reviennent aujourd'hui aux manuels papier. »"}}
];

// Expression orale
window.EO = {
t1:["Présentez-vous : qui êtes-vous, d'où venez-vous ?","Parlez-moi de votre travail ou de vos études.","Que faites-vous pendant votre temps libre ?","Décrivez votre logement et votre quartier.","Pourquoi apprenez-vous le français ?","Quels sont vos projets pour les prochaines années ?","Parlez-moi de votre famille.","Décrivez une journée typique pour vous."],
t2:[
 {s:"Vous voulez vous inscrire dans un club de sport. Posez des questions au responsable (horaires, prix, activités, matériel, inscription).",r:"responsable du club de sport"},
 {s:"Vous cherchez un appartement à louer. Vous appelez l'agence immobilière pour obtenir des informations sur une annonce (loyer, charges, surface, quartier, visite).",r:"agent immobilier"},
 {s:"Vous voulez suivre des cours de cuisine. Vous vous renseignez auprès de l'école (niveaux, durée, prix, ingrédients, certificat).",r:"secrétaire d'une école de cuisine"},
 {s:"Vous préparez un voyage organisé. Vous vous renseignez auprès d'une agence de voyages (destination, transport, hébergement, prix, annulation).",r:"conseiller d'agence de voyages"},
 {s:"Votre ami(e) vient de rentrer d'un séjour au Québec. Vous lui posez des questions sur son voyage (tutoyez-le/la).",r:"ami(e) qui revient du Québec"},
 {s:"Vous souhaitez devenir bénévole dans une association d'aide aux personnes âgées. Vous interrogez la responsable (missions, horaires, formation, engagement).",r:"responsable d'association"},
 {s:"Vous voulez adopter un animal dans un refuge. Vous posez des questions à l'employé du refuge (animaux disponibles, conditions, frais, démarches).",r:"employé d'un refuge animalier"},
 {s:"Vous voulez inscrire votre enfant à l'école du quartier. Vous posez des questions au directeur (horaires, cantine, activités, documents).",r:"directeur d'école"}],
t3:["Pensez-vous qu'il faut interdire les téléphones portables à l'école ?","Le télétravail est-il un progrès pour les salariés ?","Faut-il vivre dans un pays pour bien apprendre sa langue ?","Les réseaux sociaux rapprochent-ils ou isolent-ils les gens ?","Vaut-il mieux vivre en ville ou à la campagne ?","Faut-il rendre les transports en commun gratuits ?","L'intelligence artificielle va-t-elle supprimer plus d'emplois qu'elle n'en créera ?","Est-il important de voyager pour s'ouvrir aux autres ?","Les jeunes devraient-ils faire un service civique obligatoire ?","Faut-il limiter la publicité destinée aux enfants ?","La réussite professionnelle est-elle la clé du bonheur ?","Le sport à la télévision est-il devenu trop commercial ?"]
};

// Ressources externes recommandées
window.RES = [
{n:"Service-public.fr – nouvelles règles 2026",u:"https://www.service-public.gouv.fr/particuliers/actualites/A18713",d:"Information officielle sur les niveaux de français et l'examen civique exigés depuis 2026."},
{n:"France Éducation International – TCF IRN",u:"https://www.france-education-international.fr/test/tcf-irn",d:"Page officielle du TCF IRN : format, inscription, centres d'examen."},
{n:"France Éducation International – examen civique",u:"https://france-education-international.fr/examen-civique/examen-civique-informations-pour-les-candidats",d:"Informations officielles pour les candidats à l'examen civique."},
{n:"TV5MONDE – Apprendre le français / TCF",u:"https://apprendre.tv5monde.com/fr/tcf",d:"Simulateur officiel gratuit (80 questions, 90 min), séries d'entraînement de 40 questions par compétence, application mobile hors ligne."},
{n:"France Éducation International – exemples d'épreuves",u:"https://www.france-education-international.fr/test/exemples-epreuves-tcf",d:"Source officielle : format, exemples de sujets pour chaque épreuve, manuel du candidat."},
{n:"RFI Savoirs – Français facile",u:"https://savoirs.rfi.fr/fr/apprendre-enseigner",d:"Journal en français facile, exercices de compréhension orale, sujets type TCF."},
{n:"TV5MONDE – 7 jours sur la planète",u:"https://apprendre.tv5monde.com/fr",d:"Exercices sur l'actualité classés A1 → C1 : idéal pour la compréhension orale avancée."},
{n:"Immigration Canada – équivalences NCLC",u:"https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html",d:"Tableau officiel des correspondances score TCF Canada → NCLC."},
{n:"Le Conjugueur (Le Figaro)",u:"https://leconjugueur.lefigaro.fr/",d:"Conjugaison de tous les verbes, règles d'accord."}
];

# Prépa TCF

Plateforme de préparation au TCF à héberger soi-même : TCF IRN (carte de séjour, carte de résident, naturalisation), TCF tout public, TCF Canada et examen civique.

## Ce que contient la plateforme

**Sans IA ni clé API, tout fonctionne :**

- Examens blancs chronométrés au format officiel : TCF IRN, TCF tout public, TCF Canada, examen civique et mini-test.
- Banque de questions : 84 en compréhension écrite, 79 en compréhension orale, 54 en structures de la langue et 122 pour l'examen civique. Elle fournit plusieurs examens différents sans répétition.
- Compréhension orale lue par la voix du navigateur.
- **Autocorrection de l'écrit et de l'oral**, avec :
  - une note estimée sur 20 et un niveau CECRL, selon les critères du TCF (tâche, cohérence, lexique, grammaire) ;
  - une analyse automatique : nombre de mots, éléments demandés par la consigne, connecteurs, temps et structures, variété du vocabulaire et répétitions ;
  - environ 45 erreurs fréquentes détectées (auxiliaires, « si j'aurais », accents oubliés, prépositions de pays, subjonctif…) ;
  - un **modèle de réponse de niveau B2 pour chaque sujet** : 18 écrits TCF, 36 écrits IRN, 12 entretiens, 12 interactions et 18 points de vue ;
  - une grille d'autoévaluation à cocher.
- Interlocuteur simulé pour l'oral (tâche 2) : il répond aux questions sur les prix, les horaires, les documents, etc.
- Rapport PDF après chaque examen et bilan PDF de progression.
- 17 cours et fiches de méthode.

**Comptes et offres :**

- Inscription et connexion par e-mail et mot de passe. Les mots de passe sont chiffrés (scrypt), et les essais de connexion sont limités.
- Trois offres configurables : Découverte (gratuite), Standard et Premium, avec un prix promotionnel et une date de fin de promotion.
- Droits par offre :
  - liste des examens accessibles ;
  - nombre d'examens par mois ;
  - rapport PDF ;
  - corrections par IA par mois.
- Paiement par activation manuelle : le client choisit une offre et reçoit une référence avec vos instructions de paiement (CashPlus, Wafacash). Vous activez son offre en un clic dans l'espace admin.
- L'historique des résultats est enregistré sur le serveur pour chaque compte.

**En option, plus tard :** correction détaillée par IA. Il suffit d'ajouter une clé API Anthropic dans `.env`, et seule l'offre Premium y a accès (40 corrections par mois par défaut).

## Installation sur votre serveur (port 2443)

Il faut Docker et Docker Compose (`docker compose version`).

```bash
git clone https://github.com/Anasoufkir/prepa-tcf.git
cd prepa-tcf
cp .env.example .env
nano .env          # mettez VOTRE e-mail admin et un mot de passe solide
docker compose up -d --build
```

La plateforme est ensuite disponible sur `http://IP-DE-VOTRE-SERVEUR:2443`. Connectez-vous avec l'e-mail et le mot de passe admin choisis dans `.env`. Le lien « Admin » se trouve en haut de la page.

Pensez à ouvrir le port dans le pare-feu, par exemple `sudo ufw allow 2443/tcp`.

Le dossier `data/` est créé et ses droits sont réglés automatiquement au démarrage. Aucun `chown` n'est nécessaire.

Commandes utiles :

```bash
docker compose logs -f          # voir les journaux
docker compose restart          # redémarrer (après avoir modifié data/plans.json)
git pull && docker compose up -d --build   # mettre à jour
```

## HTTPS

Le HTTPS est fortement conseillé, car vos clients saisissent un mot de passe. La dictée vocale l'exige aussi.

### Option A : certificat Let's Encrypt directement sur le port 2443

Il faut un nom de domaine (par exemple `tcf.mondomaine.ma`) qui pointe vers votre serveur, et le port 80 ouvert pendant la création du certificat.

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d tcf.mondomaine.ma
mkdir -p certs
sudo cp /etc/letsencrypt/live/tcf.mondomaine.ma/fullchain.pem certs/
sudo cp /etc/letsencrypt/live/tcf.mondomaine.ma/privkey.pem certs/
```

Dans `.env`, décommentez ces deux lignes :

```
TLS_CERT=/certs/fullchain.pem
TLS_KEY=/certs/privkey.pem
```

Puis lancez `docker compose up -d`. La plateforme répond alors sur `https://tcf.mondomaine.ma:2443`.

Le certificat est valable 90 jours. Pour le renouveler, lancez `sudo certbot renew`, recopiez les deux fichiers, puis `docker compose restart`.

### Option B : sans nom de domaine (certificat auto-signé)

```bash
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj "/CN=prepa-tcf" \
  -keyout certs/privkey.pem -out certs/fullchain.pem
```

Activez `TLS_CERT` et `TLS_KEY` dans `.env` comme dans l'option A. Le navigateur affichera un avertissement, ce qui convient pour un usage personnel mais pas pour des clients.

### Option C : derrière Nginx ou Caddy

Si un proxy fait déjà le HTTPS, laissez `TLS_CERT` et `TLS_KEY` vides, ajoutez `COOKIE_SECURE=1` dans `.env`, et faites pointer le proxy vers `http://127.0.0.1:2443`.

## Personnaliser les offres et les prix

Au premier démarrage, le fichier `data/plans.json` est créé. Modifiez-le, puis lancez `docker compose restart`.

- `prix` est le prix normal et `promo` le prix promotionnel, en MAD par mois. La promotion s'arrête à la date `promo.jusqu_au`.
- `examens` : `"*"` donne accès à tout, ou une liste comme `["mini","civ","irnco","irnce"]`.
- Les identifiants d'examens sont `irn`, `tpc`, `tp`, `civ`, `irnco`, `irnce`, `irnee`, `irneo`, `canada`, `co`, `ce`, `ee`, `eo` et `mini`.
- `examens_par_mois` : un nombre, ou `null` pour un accès illimité.
- `pdf` : `true` ou `false`.
- `ia_par_mois` : le nombre de corrections par IA (0 = aucune).
- `paiement` : **remplacez les « À COMPLÉTER »** par le nom du bénéficiaire CashPlus ou Wafacash et votre numéro WhatsApp.

Avec 3 et 6 mois, la remise est de 10 % et 20 %.

## Sécurité des connexions

- **Mot de passe admin** : écrivez-le seulement dans le fichier `.env` de votre serveur (`ADMIN_PASSWORD=...`), jamais dans le code ni sur GitHub. Il est appliqué à chaque démarrage : pour en changer, modifiez `.env` puis lancez `docker compose up -d`.
- **Blocage automatique** : après **3 échecs de connexion**, l'adresse IP d'où viennent les essais est bloquée pendant 60 minutes, pour tous les comptes. Ces réglages se changent dans `.env` :
  - `LOGIN_MAX_ATTEMPTS` : le nombre d'échecs autorisés ;
  - `LOGIN_BLOCK_MINUTES` : la durée du blocage (`0` = blocage jusqu'au déblocage manuel) ;
  - `ALLOWED_IPS` : les adresses jamais bloquées, par exemple la vôtre.
- **Débloquer une adresse** :
  - dans **Mon compte → Administration → Adresses bloquées** ;
  - ou, si c'est vous qui êtes bloqué, avec `UNBLOCK_IPS=votre.ip` (ou `all`) dans `.env`, puis `docker compose up -d`. Videz ensuite la ligne.
- Si un proxy (Nginx, Caddy) est placé devant la plateforme, ajoutez `TRUST_PROXY=1` pour que le blocage vise l'adresse réelle du visiteur.

## Gérer les clients (espace admin)

Allez dans **Mon compte → Administration** :

- **Demandes de paiement** : quand vous recevez un paiement, cliquez sur « Paiement reçu : activer ». L'offre est prolongée de la durée payée.
- **Comptes** : vous pouvez changer l'offre de quelqu'un à la main ou lui créer un nouveau mot de passe (en cas d'oubli).

Toutes les données se trouvent dans le dossier `data/`. **Sauvegardez-le régulièrement**, par exemple avec `tar czf sauvegarde-$(date +%F).tgz data/`.

## Activer l'IA plus tard (optionnel)

1. Créez un compte sur https://console.anthropic.com puis une clé API.
2. Dans `.env`, renseignez `ANTHROPIC_API_KEY=sk-ant-...`, puis lancez `docker compose up -d`.
3. Les abonnés Premium obtiennent alors une correction détaillée (erreurs, explications, version améliorée) et de nouvelles questions générées. Les autres comptes gardent l'autocorrection.

Chaque correction est facturée sur votre compte Anthropic (de l'ordre de quelques centimes). Le quota mensuel de l'offre Premium (`ia_par_mois`) limite votre dépense.

## Limites à connaître

- L'autocorrection sans IA donne une **estimation** fondée sur des indices mesurables. Elle ne remplace pas un correcteur humain, surtout pour la prononciation, qui n'est pas évaluée. Les modèles de réponses et la grille servent à compléter cette estimation.
- La voix de la compréhension orale est celle du navigateur. Une voix française installée sur l'appareil donne un meilleur rendu.
- La dictée vocale ne fonctionne que dans Chrome et Edge, et seulement en HTTPS.
- La pondération officielle des QCM n'est pas publiée : le score sur 699 est une estimation.

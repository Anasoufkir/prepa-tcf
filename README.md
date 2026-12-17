# Prépa TCF dans Docker

## Lancer

```bash
cp .env.example .env        # puis mettre votre clé dans .env (voir plus bas)
docker compose up --build
```

Ouvrir http://localhost:8080

Sans Docker Compose :

```bash
docker build -t prepa-tcf .
docker run -p 8080:8080 --env-file .env prepa-tcf
```

## La clé API (pour la correction IA)

Sur claude.ai, la correction des productions écrites et orales passe par Claude, sans clé.
Dans Docker, ce n'est plus le cas : le serveur appelle l'API Anthropic avec **votre** clé.

1. Créez une clé sur https://console.anthropic.com (compte Console, distinct de claude.ai).
2. Mettez-la dans `.env` : `ANTHROPIC_API_KEY=sk-ant-...`
3. Les appels sont facturés sur ce compte (une correction EE ou EO coûte quelques centimes).

La clé reste sur le serveur, elle n'est jamais envoyée au navigateur. Le fichier `.env` n'est pas copié dans l'image.
Options : `CLAUDE_MODEL` (par défaut `claude-opus-5-5`) et `CLAUDE_EFFORT` (`low`, `medium`, `high`).

Sans clé, tout fonctionne sauf la correction IA : l'écran de résultats l'indique, et le PDF est généré sans ce bloc.

## Ce qui change par rapport à la version claude.ai

| Fonction | Sur claude.ai | Dans Docker |
|---|---|---|
| QCM, chronomètres, scores, cours, PDF | identique | identique |
| Correction IA de l'écrit et de l'oral | Claude intégré | API Anthropic avec votre clé (`/api/sample`) |
| Voix de la compréhension orale | voix de claude.ai | voix du navigateur (synthèse vocale française du système) |
| Dictée pour l'expression orale | dictée de claude.ai | reconnaissance vocale du navigateur : **Chrome ou Edge** seulement |
| Historique et progrès | compte claude.ai | stockés dans le navigateur (localStorage), propres à chaque appareil |

Conseil : pour une meilleure voix, installez une voix française dans le système (Windows/macOS proposent des voix « Amélie », « Thomas »…).

## Contenu

- `Dockerfile`, `docker-compose.yml`, `.env.example`, `.dockerignore`
- `docker/server.js` : petit serveur Node (fichiers + `/api/health` + `/api/sample`, limite de 30 corrections par minute et par IP)
- `docker/local-shim.js` : remplace les fonctions claude.ai par les équivalents ci-dessus
- le reste : la plateforme (HTML/JS, banques de questions, jsPDF)

## Mise en ligne

Pour un serveur public, placez-le derrière un proxy HTTPS (Caddy, Nginx, Traefik). La dictée du navigateur exige HTTPS (ou localhost).

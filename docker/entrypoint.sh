#!/bin/sh
# Démarre en root uniquement pour préparer les dossiers et les droits,
# puis lance le serveur avec l'utilisateur « node » (sans privilèges).
set -e
DATA="${DATA_DIR:-/data}"
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$DATA/history"
  chown -R node:node "$DATA"
  # Les certificats montés (souvent lisibles par root seulement) sont copiés pour l'utilisateur node.
  if [ -n "$TLS_CERT" ] && [ -n "$TLS_KEY" ] && [ -f "$TLS_CERT" ] && [ -f "$TLS_KEY" ]; then
    mkdir -p /app/tls
    cp "$TLS_CERT" /app/tls/cert.pem && cp "$TLS_KEY" /app/tls/key.pem
    chown -R node:node /app/tls && chmod 600 /app/tls/key.pem
    export TLS_CERT=/app/tls/cert.pem TLS_KEY=/app/tls/key.pem
  fi
  exec su node -s /bin/sh -c 'exec "$0" "$@"' -- "$@"
fi
mkdir -p "$DATA/history"
exec "$@"

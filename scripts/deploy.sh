#!/usr/bin/env bash
# Deploy ke server via SSH: salin kode + .env.production, lalu build & jalankan stack Docker di server.
#
#   scripts/deploy.sh <ssh-host> [direktori-di-server]
#   scripts/deploy.sh 153.92.9.193 /opt/tka
#
# Butuh: rsync & ssh di lokal; Docker + Docker Compose v2 di server.
set -euo pipefail

HOST="${1:?Pakai: scripts/deploy.sh <ssh-host> [direktori]}"
DIR="${2:-/opt/tka}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE="docker compose --env-file .env.production"

[ -f "$ROOT/.env.production" ] || { echo ".env.production belum ada (salin dari .env.production.example)."; exit 1; }

echo "==> Menyalin kode ke $HOST:$DIR"
ssh "$HOST" "mkdir -p '$DIR'"
rsync -az --delete \
  --exclude .git --exclude loadtest --exclude docs --exclude node_modules --exclude vendor --exclude public/build --exclude public/hot \
  --exclude '.env' --exclude '.env.docker' --exclude '.env.backup' --exclude 'database/*.sqlite' \
  --exclude 'storage/logs/*' --exclude 'storage/framework/*/*' --exclude 'bootstrap/cache/*.php' \
  "$ROOT/" "$HOST:$DIR/"
ssh "$HOST" "chmod 600 '$DIR/.env.production'"

echo "==> Build & jalankan stack"
ssh "$HOST" "cd '$DIR' && $COMPOSE up -d --build --remove-orphans && $COMPOSE ps"

PORT="$(grep -E '^HTTP_PORT=' "$ROOT/.env.production" | cut -d= -f2)"
PORT="${PORT:-80}"
case "$PORT" in *:*) ;; *) PORT="127.0.0.1:$PORT" ;; esac

echo "==> Cek kesehatan (http://$PORT/up)"
ssh "$HOST" "curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://$PORT/up"

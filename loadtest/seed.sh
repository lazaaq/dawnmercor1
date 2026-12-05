#!/usr/bin/env bash
# Siapkan data uji load test di server: sekolah/event "ZZ LOADTEST" + N akun siswa lt1..ltN@loadtest.invalid
# yang sudah memakai token dan memulai sesi pertama. Hasilnya ditulis ke loadtest/users.json (dibaca exam.js).
#
# Pakai:
#   LT_PASS='password-uji' loadtest/seed.sh [jumlah-siswa] [ssh-host] [direktori-di-server]
# Contoh:
#   LT_PASS='rahasia-uji-123' loadtest/seed.sh 200
set -euo pipefail

N="${1:-200}"
HOST="${2:-lazaaq@100.123.135.38}"
DIR="${3:-/home/lazaaq/apps/tka.lanasa.web.id}"
: "${LT_PASS:?Set dulu LT_PASS, mis. LT_PASS='password-uji' loadtest/seed.sh 200}"
HERE="$(cd "$(dirname "$0")" && pwd)"
COMPOSE="cd '$DIR' && docker compose --env-file .env.production exec -T"
# Nama file unik di /tmp container, supaya tidak bentrok dengan sisa file dari run sebelumnya.
ID="$(date +%s)"
SEED="/tmp/lt-seed-$ID.php"
OUT="/tmp/lt-$ID.json"

echo "==> Menyalin seed.php ke container app"
ssh "$HOST" "$COMPOSE app sh -c 'cat > $SEED'" < "$HERE/seed.php"

echo "==> Membuat $N akun uji (bisa 1-2 menit)"
ssh "$HOST" "$COMPOSE -e LT_N=$N -e LT_OUT=$OUT -e LT_PASS=$(printf %q "$LT_PASS") app sh -c 'cd /var/www/html && php artisan tinker --execute=\"\$(cat $SEED)\"'"

echo "==> Mengambil users.json"
ssh "$HOST" "$COMPOSE app cat $OUT" > "$HERE/users.json"
ssh "$HOST" "$COMPOSE app rm -f $SEED $OUT"

echo "==> Selesai: $(grep -o '"email"' "$HERE/users.json" | wc -l | tr -d ' ') akun di $HERE/users.json"

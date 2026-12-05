#!/usr/bin/env bash
# Hapus semua data load test dari server: akun lt*@loadtest.invalid, event "zz-loadtest" beserta attempt/jawaban
# (ikut terhapus lewat cascade), dan sekolah "ZZ LOADTEST (hapus)". Data asli tidak disentuh.
#
# Pakai:
#   loadtest/cleanup.sh [ssh-host] [direktori-di-server]
set -euo pipefail

HOST="${1:-lazaaq@100.123.135.38}"
DIR="${2:-/home/lazaaq/apps/tka.lanasa.web.id}"
HERE="$(cd "$(dirname "$0")" && pwd)"

PHP='
$users = App\Models\User::where("email", "like", "lt%@loadtest.invalid")->delete();
$events = App\Models\Event::where("slug", "zz-loadtest")->delete();
$schools = App\Models\School::where("name", "ZZ LOADTEST (hapus)")->delete();
echo "dihapus: {$users} akun, {$events} event, {$schools} sekolah\n";
echo "sisa: ".App\Models\User::where("email", "like", "%@loadtest.invalid")->count()." akun uji, total akun ".App\Models\User::count().", total attempt ".App\Models\Attempt::count()."\n";
'

ssh "$HOST" "cd '$DIR' && docker compose --env-file .env.production exec -T app sh -c 'cat > /tmp/lt-clean-$$.php'" <<<"$PHP"
ssh "$HOST" "cd '$DIR' && docker compose --env-file .env.production exec -T app sh -c 'cd /var/www/html && php artisan tinker --execute=\"\$(cat /tmp/lt-clean-$$.php)\" && rm -f /tmp/lt-clean-$$.php'"
rm -f "$HERE/users.json"

#!/usr/bin/env bash
# Toggle server pi4 antara mode "semua aplikasi" dan mode "fokus" (hanya tka.lanasa.web.id).
#
# Pakai dari laptop:
#   scripts/focus-mode.sh on      # hentikan semua aplikasi lain, sisakan TKA
#   scripts/focus-mode.sh off     # nyalakan lagi persis yang tadi dihentikan
#   scripts/focus-mode.sh status  # lihat mode saat ini
# Opsional argumen ke-2: ssh host (default lazaaq@100.123.135.38).
#
# Yang TIDAK pernah dihentikan (jalur trafik TKA + akses server):
#   container compose project "tka", docker, cloudflared, nginx, ssh, tailscaled.
# Yang dihentikan saat "on" hanya yang sedang jalan; daftarnya disimpan di ~/.focus-mode/ di server
# supaya "off" mengembalikan persis keadaan semula. Data aplikasi tidak disentuh (stop, bukan hapus).
set -euo pipefail

ACTION="${1:-status}"
HOST="${2:-lazaaq@100.123.135.38}"

# Dijalankan di laptop: salin script ini ke server lalu jalankan di sana (ssh -t supaya sudo bisa minta password).
if [[ "${FOCUS_REMOTE:-}" != 1 ]]; then
    ssh "$HOST" 'mkdir -p ~/.focus-mode'
    scp -q "$0" "$HOST:.focus-mode/focus-mode.sh"
    exec ssh -t "$HOST" "FOCUS_REMOTE=1 bash ~/.focus-mode/focus-mode.sh $ACTION"
fi

# ---- Mulai dari sini berjalan di server ----
STATE=~/.focus-mode
KEEP_PROJECT=tka
# Service host yang dihentikan saat mode fokus (hanya jika sedang aktif).
SERVICES=(netdata mariadb mediamtx php8.3-fpm cekvps-agent)
USER_SERVICES=(openclaw-gateway)

others() {
    docker ps --format '{{.Names}} {{.Label "com.docker.compose.project"}}' | awk -v keep="$KEEP_PROJECT" '$2 != keep {print $1}'
}

case "$ACTION" in
on)
    if [[ -f $STATE/containers.txt ]]; then
        echo "Sudah dalam mode fokus. Jalankan 'off' dulu kalau ingin mengulang."
        exit 1
    fi
    others > "$STATE/containers.txt"
    : > "$STATE/services.txt"
    for s in "${SERVICES[@]}"; do systemctl is-active --quiet "$s" && echo "$s" >> "$STATE/services.txt" || true; done
    : > "$STATE/user-services.txt"
    for s in "${USER_SERVICES[@]}"; do systemctl --user is-active --quiet "$s" && echo "$s" >> "$STATE/user-services.txt" || true; done

    echo "==> Menghentikan $(wc -l < "$STATE/containers.txt") container lain"
    [[ -s $STATE/containers.txt ]] && xargs docker stop -t 20 < "$STATE/containers.txt" > /dev/null
    if [[ -s $STATE/services.txt ]]; then
        echo "==> Menghentikan service: $(tr '\n' ' ' < "$STATE/services.txt")(butuh password sudo)"
        xargs sudo systemctl stop < "$STATE/services.txt"
    fi
    if [[ -s $STATE/user-services.txt ]]; then
        echo "==> Menghentikan user service: $(tr '\n' ' ' < "$STATE/user-services.txt")"
        xargs systemctl --user stop < "$STATE/user-services.txt"
    fi
    echo "==> Mode fokus AKTIF. Kembalikan dengan: scripts/focus-mode.sh off"
    ;;
off)
    if [[ ! -f $STATE/containers.txt ]]; then
        echo "Tidak sedang dalam mode fokus."
        exit 0
    fi
    if [[ -s $STATE/services.txt ]]; then
        echo "==> Menyalakan service: $(tr '\n' ' ' < "$STATE/services.txt")(butuh password sudo)"
        xargs sudo systemctl start < "$STATE/services.txt"
    fi
    [[ -s $STATE/user-services.txt ]] && xargs systemctl --user start < "$STATE/user-services.txt"
    echo "==> Menyalakan $(wc -l < "$STATE/containers.txt") container"
    [[ -s $STATE/containers.txt ]] && xargs docker start < "$STATE/containers.txt" > /dev/null
    rm -f "$STATE/containers.txt" "$STATE/services.txt" "$STATE/user-services.txt"
    echo "==> Mode normal: semua aplikasi menyala lagi."
    ;;
status)
    [[ -f $STATE/containers.txt ]] && echo "Mode: FOKUS (hanya TKA)" || echo "Mode: NORMAL (semua aplikasi)"
    echo "Container jalan: $(docker ps -q | wc -l) (TKA: $(docker ps -q --filter label=com.docker.compose.project=$KEEP_PROJECT | wc -l))"
    for s in "${SERVICES[@]}"; do printf '  %-14s %s\n' "$s" "$(systemctl is-active "$s" 2>/dev/null || true)"; done
    uptime
    free -m | awk 'NR==2 {print "RAM terpakai: " $3 " / " $2 " MB"}'
    ;;
*)
    echo "Pakai: scripts/focus-mode.sh on|off|status [ssh-host]"
    exit 1
    ;;
esac

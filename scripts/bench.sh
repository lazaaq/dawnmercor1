#!/usr/bin/env bash
# Benchmark rekap nilai + simpan jawaban dalam satu perintah.
#   scripts/bench.sh before            # ukur kondisi sekarang, label "before"
#   scripts/bench.sh after             # setelah optimasi; JSON dibandingkan dengan snapshot
#   SEED=1 PARTICIPANTS=2000 scripts/bench.sh before   # seed ulang data dulu (snapshot ikut diperbarui)
set -euo pipefail
cd "$(dirname "$0")/.."

LABEL="${1:-run}"
RUNS="${RUNS:-5}"
PARTICIPANTS="${PARTICIPANTS:-2000}"

if [[ "${SEED:-0}" == "1" ]]; then
  php artisan bench:seed --participants="$PARTICIPANTS"
  php artisan bench:recap --runs=1 --warmup=0 --save-snapshot --label=snapshot >/dev/null || true
  rm -f benchmarks/results/recap-snapshot-*.json
  echo "Snapshot JSON baru disimpan di storage/app/bench/"
fi

php artisan bench:recap --runs="$RUNS" --label="$LABEL" || status=$?
php artisan bench:answers --count="${ANSWERS:-500}" --label="$LABEL"
php artisan test --filter=ScoreRecapTest
exit "${status:-0}"

# Performa endpoint rekap nilai

Dokumen kerja untuk mengoptimasi endpoint **rekap nilai tryout** tanpa mengubah respons JSON
dan tanpa memperlambat penyimpanan jawaban.

## Target

| Metrik | Target |
|---|---|
| Waktu respons | < 2000 ms |
| Memori puncak PHP | < 128 MB |
| Query database | ≤ 10 per permintaan |
| Respons JSON | identik byte-per-byte dengan baseline |
| Simpan jawaban | tidak melambat signifikan |

## Endpoint

| Route | Akses | Controller |
|---|---|---|
| `GET /admin/event/{slug}/rekap` | superadmin | `Admin\EventController@recap` |
| `GET /sekolah/event/{slug}/rekap` | operator sekolah pemilik event | `School\SchoolController@recap` |

Keduanya memanggil `App\Services\ScoreRecap::build()` ([app/Services/ScoreRecap.php](../app/Services/ScoreRecap.php)).

Isi respons: `event`, `summary` (jumlah peserta, rata-rata, median, tertinggi, terendah),
`distribution` (sebaran nilai per 10 poin), `subjects` (statistik per mapel + per soal + jumlah
pemilih tiap opsi), dan `ranking` (semua peserta beserta nilai per mapel).

Jalur simpan jawaban: `PUT /ujian/{attempt}/sesi/{section}/jawaban` →
`AttemptService::saveAnswer()` ([app/Services/AttemptService.php](../app/Services/AttemptService.php)).

## Kondisi baseline (sebelum optimasi)

Implementasi baseline memuat semua attempt, sesi, dan jawaban sebagai model Eloquent lalu
menghitung semuanya di PHP, dengan lazy loading per attempt dan per sesi:

- per attempt: `participant`, `sections` → 2 query × N peserta
- per sesi: `tryoutSection`, `subject`, `answers` → 3 query × N × 5 sesi
- ±225 ribu baris `attempt_answers` di-hydrate sebagai model sekaligus

Hasil pengukuran (2.000 peserta, 10.000 sesi, ±225 ribu jawaban; MacBook, PHP 8.3 CLI, MariaDB lokal,
`APP_DEBUG=true`, tanpa OPcache):

| Metrik | Baseline | Target | Status |
|---|---|---|---|
| Waktu respons | ±16 s (median), maks ±20 s | < 2000 ms | ❌ |
| Memori puncak | ±446 MB | < 128 MB | ❌ (di PHP-FPM default 128M permintaan ini crash) |
| Query | 34.206 | ≤ 10 | ❌ |
| Simpan jawaban | ±1,5 ms rata-rata, 5 query | tetap | — |

File mentah: `benchmarks/results/recap-before-*.json` dan `benchmarks/results/answers-before-*.json`.

Indeks yang ada sekarang di tabel panas:

| Tabel | Indeks |
|---|---|
| `attempts` | `PRIMARY(id)`, `unique(event_id, user_id)`, `unique(participant_id)`, `(status)`, `(tryout_id, status, score)`, `(user_id, tryout_id)` |
| `attempt_sections` | `PRIMARY(id)`, `unique(attempt_id, tryout_section_id)`, `(tryout_section_id)` |
| `attempt_answers` | `PRIMARY(id)`, `unique(attempt_section_id, question_id)`, `(question_id)` |
| `participants` | `PRIMARY(id)`, `unique(number)`, `(event_id)` |
| `questions` | `PRIMARY(id)`, `(tryout_section_id, sort)` |
| `question_options` | `PRIMARY(id)`, `(question_id)` |

## Cara mengukur

Semua perintah dijalankan dari root proyek. Butuh database lokal (`.env`, MySQL/MariaDB).

```bash
# 1. Data benchmark: 2.000 peserta (±90% selesai, ±10% masih mengerjakan) + snapshot JSON
SEED=1 scripts/bench.sh before

# 2. Ukur ulang kapan saja (tanpa seed ulang): rekap + simpan jawaban + test kontrak
scripts/bench.sh after
```

Perintah satuan:

| Perintah | Fungsi |
|---|---|
| `php artisan bench:seed --participants=2000` | Buat ulang event `bench-recap` (deterministik, `--seed=42`). Akun: `bench-admin@tka.test`, `bench-sekolah@tka.test` (password `password`). |
| `php artisan bench:recap --runs=5 --label=after` | Ukur endpoint lewat HTTP kernel: waktu, memori puncak, jumlah query, kecocokan JSON. Exit code 2 jika ada target yang gagal. |
| `php artisan bench:recap --save-snapshot` | Simpan respons sekarang sebagai acuan (`storage/app/bench/recap-bench-recap.json`). Lakukan **hanya** pada kode baseline. |
| `php artisan bench:recap --as=school` | Ukur lewat route operator sekolah. |
| `php artisan bench:answers --count=500 --label=after` | Ukur `saveAnswer` (insert + update) di sesi yang masih berjalan; data jawaban dikembalikan seperti semula. |
| `php artisan test --filter=ScoreRecapTest` | Test kontrak JSON (struktur, nilai, urutan ranking, akses). |

Catatan pengukuran:

- `bench:recap` berjalan di satu proses CLI dengan `memory_limit=-1` supaya baseline tidak crash;
  memori yang dilaporkan adalah `memory_get_peak_usage()` setelah di-reset per run.
- Jumlah query mencakup semua query permintaan (termasuk session), sama seperti yang dilihat server.
- Snapshot JSON hanya berlaku untuk database yang membuatnya (id baris bergantung auto-increment).
  Setelah `bench:seed` ulang, snapshot harus dibuat ulang **dari kode baseline**.
- Untuk analisis query di phpMyAdmin, buka tab SQL dan jalankan [benchmarks/explain.sql](../benchmarks/explain.sql).

## Alur kerja yang disarankan

1. Pastikan berada di kode baseline, lalu `SEED=1 scripts/bench.sh before`.
2. Analisis query & indeks (`benchmarks/explain.sql` di phpMyAdmin).
3. Refactor `ScoreRecap::build()` (agregasi di SQL / batch, tanpa hydrate semua jawaban).
4. Tambah indeks lewat migrasi baru (jangan edit migrasi lama) — `php artisan migrate`.
5. `scripts/bench.sh after` → semua baris harus `PASS`, JSON `identical`, `bench:answers` tidak melambat.
6. Isi tabel "sesudah" di bawah, commit beserta `benchmarks/results/*-after-*.json`.

## Hasil sesudah optimasi

| Metrik | Baseline | Sesudah | Target |
|---|---|---|---|
| Waktu respons (median / maks) | ±16 s / ±20 s | _isi_ | < 2000 ms |
| Memori puncak | ±446 MB | _isi_ | < 128 MB |
| Query | 34.206 | _isi_ | ≤ 10 |
| JSON identik | — | _isi_ | ya |
| Simpan jawaban (rata-rata / p95) | ±1,5 ms / ±2,3 ms | _isi_ | tidak melambat |

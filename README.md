# Tryout TKA SMA

Aplikasi tryout **Tes Kemampuan Akademik (TKA) jenjang SMA** berbasis **event + token sekolah**: 3 mapel wajib (Bahasa Indonesia, Matematika, Bahasa Inggris) + 2 mapel pilihan, timer per mapel, autosave jawaban, nilai per mapel, pembahasan, dan ranking. UI mengikuti gaya aplikasi *campus-today*.

## Peran

| Peran | Bisa apa |
|---|---|
| **Superadmin** | Kelola bank soal (paket, mapel, soal, impor/ekspor JSON), sekolah + akun operator, event, dan token per sekolah (kuota, ganti kode). |
| **Sekolah** | Lihat token & sisa kuota tiap event, hasil siswa per mapel, ranking internal, ekspor CSV. |
| **Siswa** | Daftar sendiri, masukkan token dari sekolah, kerjakan tryout (1× per event), lihat hasil, pembahasan, ranking nasional & sekolah. |

Alur: superadmin menyiapkan paket soal (tandai *siap dipakai*) → membuat event (paket + jadwal) → memilih sekolah peserta (token `XXXX-XXXX` + kuota dibuat otomatis) → sekolah membagikan token → siswa memasukkan token di menu **Ikuti Tryout**.

Akun sekolah dibuat superadmin; password sementara tampil sekali setelah dibuat / di-reset.

## Stack

| Lapisan | Teknologi |
|---|---|
| Backend | Laravel 12 (PHP 8.3) |
| Frontend | Inertia.js + React 18, Tailwind CSS 3 + daisyUI 4, Chart.js |
| Database | PostgreSQL 16 |
| Cache / session / queue | Redis 7 |
| Runtime | `serversideup/php:8.3-fpm-nginx-alpine` (Nginx + PHP-FPM, OPcache) |
| Edge proxy | Caddy 2 (HTTPS otomatis + load balancing ke semua replika app) |

**Kenapa scalable:** container `app` stateless (session, cache, dan queue di Redis; log ke stderr), jadi bisa diperbanyak dengan `--scale app=N` di belakang Caddy. Timer ujian dihitung di server (`deadline_at`), ranking di-cache di Redis, dan migrasi berjalan sekali per deploy di service `migrate` (`--isolated`).

## Struktur domain

```
subjects ─┐
tryouts ──┴─ tryout_sections (mapel + durasi) ── questions (single | complex) ── question_options
events (paket + jadwal) ── event_tokens (sekolah, kode, kuota)
users ── attempts (event, token) ── attempt_sections (timer & skor per mapel) ── attempt_answers (option_ids JSON)
schools ── users (operator, role "school")
```

- Kuota dicek ulang dengan `lockForUpdate` saat siswa mulai, jadi tidak terlampaui walau banyak siswa mulai bersamaan. Satu siswa satu attempt per event (unique index).

- Skor mapel = benar / jumlah soal × 100. PG kompleks benar hanya jika **semua** opsi benar dipilih dan tidak ada opsi salah.
- Skor tryout = rata-rata skor mapel yang dikerjakan.
- `tka:finalize-expired` (scheduler, tiap 5 menit) menutup sesi yang waktunya habis tetapi ditinggal siswa.
- Paket yang sudah punya peserta **terkunci strukturnya**: mapel/soal/opsi tidak bisa ditambah atau dihapus (jawaban peserta menyimpan ID opsi). Teks, kunci, dan durasi tetap bisa diubah.

## Deploy dengan Docker (production)

Butuh server dengan Docker + Docker Compose, dan DNS domain mengarah ke server.

```bash
cp .env.production.example .env
# isi APP_KEY, DB_PASSWORD, APP_URL, SITE_ADDRESS (domain)
docker compose run --rm --no-deps app php artisan key:generate --show   # salin ke APP_KEY
docker compose up -d --build
```

Buat akun admin: daftar lewat `/register`, lalu:

```bash
docker compose exec app php artisan tka:make-admin email@kamu.com
```

Akun itu menjadi **superadmin** (menu Ringkasan, Event & Token, Sekolah, Bank Soal, Impor JSON).

**Di balik Cloudflare Tunnel:** isi `SITE_ADDRESS=:80` (TLS sudah di Cloudflare), `APP_URL=https://domain`, lalu arahkan service tunnel ke `http://localhost:${HTTP_PORT}`. Laravel otomatis membuat URL https jika `APP_URL` https.

Impor bank soal lewat CLI (contoh paket ada di `database/data/`):

```bash
docker compose exec app php artisan tka:import database/data/tka-sma-paket-1.json
```

Skala horizontal:

```bash
docker compose up -d --scale app=3 --scale worker=2
```

Update aplikasi: `git pull && docker compose up -d --build` (service `migrate` menjalankan migrasi sebelum `app` start).

### Uji stack Docker di lokal

Buat `.env.docker` dari `.env.production.example` dengan `SITE_ADDRESS=:80`, `APP_ENV=staging`, `SESSION_SECURE_COOKIE=false`, lalu tambahkan `ENV_FILE=.env.docker` dan `HTTP_PORT=8088`:

```bash
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker exec app php artisan db:seed --force   # paket contoh + akun demo (non-production)
```

Buka http://localhost:8088. Akun demo (siswa, sekolah, superadmin) dan event demo dengan token `DEMO-TKA7` ada di `database/seeders/DatabaseSeeder.php` (hanya dibuat jika `APP_ENV` bukan `production`).

## Development tanpa Docker

```bash
composer install && npm install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed      # SQLite
composer run dev                # server + queue + vite
php artisan test
```

## Rekap nilai (JSON) & benchmark performa

`GET /admin/event/{slug}/rekap` (superadmin) dan `GET /sekolah/event/{slug}/rekap` (operator sekolah) mengembalikan rekap nilai event: ringkasan, sebaran nilai, statistik per mapel/soal/opsi, dan ranking. Implementasinya ada di `app/Services/ScoreRecap.php`; kontrak JSON dikunci oleh `tests/Feature/ScoreRecapTest.php`.

Benchmark (waktu, memori puncak, jumlah query, kecocokan JSON, kecepatan simpan jawaban):

```bash
SEED=1 scripts/bench.sh before   # seed 2.000 peserta + snapshot JSON + ukur baseline
scripts/bench.sh after           # ukur ulang setelah optimasi
```

Target, hasil baseline, dan alur kerja optimasi: [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## Format bank soal (JSON)

```json
{
  "tryout": { "slug": "tka-sma-paket-2", "title": "Tryout TKA SMA Paket 2", "elective_count": 2, "is_published": true },
  "sections": [
    { "subject": "matematika", "duration_minutes": 75, "questions": [
      { "type": "single", "stimulus": null, "body": "2 + 2 = ...", "explanation": "…",
        "options": [ { "body": "3" }, { "body": "4", "correct": true } ] }
    ] }
  ]
}
```

`subject` memakai kode dari `SubjectSeeder`. Body soal boleh berisi HTML. Impor ulang paket yang sudah punya peserta ditolak kecuali `--replace` (hasil peserta ikut terhapus).

> Durasi dan jumlah soal di paket contoh (`tka-sma-paket-1.json`) hanya untuk demo.

### Paket TKA SMA 2026 · Paket A

`database/data/paket/tka-sma-2026-paket-a.json` berisi 185 soal orisinal mengikuti struktur TKA SMA 2026 (Bahasa Indonesia & Bahasa Inggris 30 soal/75 menit, Matematika 25 soal/75 menit, Fisika/Kimia/Biologi/Ekonomi masing-masing 25 soal/60 menit), berbasis stimulus, PG dan PG kompleks, lengkap dengan pembahasan. Paket diimpor sebagai draf; tandai *siap dipakai* setelah ditinjau guru mapel.

Sumber yang mudah diedit ada di `database/data/sources/tka-sma-2026-a/` (satu file per mapel, stimulus dipakai bersama, kunci berupa indeks opsi). Setelah mengedit, susun ulang dan validasi:

```bash
python3 database/data/sources/build.py database/data/sources/tka-sma-2026-a database/data/paket/tka-sma-2026-paket-a.json
```

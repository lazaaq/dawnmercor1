# Load test Tryout TKA

Mengukur berapa siswa yang bisa mengerjakan ujian bersamaan. Folder ini tidak ikut di-deploy.

Butuh: `k6` (`brew install k6`), akses SSH ke server (default `lazaaq@100.123.135.38`).

> Load test membebani server produksi. Jalankan di luar jam ujian sungguhan.

## 1. Siapkan data uji

Buat password uji (bebas, jangan password asli), lalu jalankan seed. Angka = jumlah siswa.

```bash
export LT_PASS='ganti-password-uji'
loadtest/seed.sh 200
```

Hasil: sekolah dan event `ZZ LOADTEST`, akun `lt1@loadtest.invalid` … `lt200@loadtest.invalid`
(semua sudah memakai token dan memulai sesi pertama), serta file `loadtest/users.json`.
Menjalankan ulang aman: akun yang sudah ada dipakai lagi.

## 2. Buka tunnel ke server

Tes langsung ke server (melewati Cloudflare) supaya yang terukur adalah kemampuan server, bukan batas Cloudflare.

```bash
ssh -f -N -L 13060:127.0.0.1:3060 lazaaq@100.123.135.38
```

## 3. Jalankan k6

```bash
LT_PASS="$LT_PASS" VUS=200 THINK=30 k6 run loadtest/exam.js
```

- `VUS`: jumlah siswa maksimum (≤ jumlah akun di `users.json`). Naik bertahap 25% → 50% → 75% → 100% dalam ±8 menit.
- `THINK`: rata-rata jeda antar-jawaban (detik). 30 = siswa santai, 15 = siswa cepat.

Baca hasil di ringkasan akhir:

| Baris | Arti | Target |
|---|---|---|
| `http_req_duration p(95)` | 95% request selesai di bawah waktu ini | < 1 s |
| `http_req_failed` | persen request gagal / timeout | < 1% |
| `checks` | login, buka ujian, simpan jawaban berhasil | ~100% |

Tanda ✓ / ✗ di `thresholds` menunjukkan lulus atau tidak. Pantau server di terminal lain: `ssh lazaaq@100.123.135.38 htop`.

## 4. Bersihkan

Wajib setelah selesai, supaya akun dan event uji tidak tertinggal di produksi.

```bash
loadtest/cleanup.sh
```

Tutup tunnel: `pkill -f "13060:127.0.0.1:3060"`.

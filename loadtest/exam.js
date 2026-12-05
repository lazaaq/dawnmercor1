// k6 load test: siswa login lalu mengerjakan ujian (buka halaman ujian + autosave jawaban).
//
// Pakai (lihat README.md):
//   LT_PASS='password-uji' k6 run loadtest/exam.js
// Variabel opsional:
//   BASE   default http://127.0.0.1:13060 (SSH tunnel langsung ke server, melewati Cloudflare)
//   VUS    jumlah siswa maksimum, default 200 (tidak boleh melebihi jumlah akun di users.json)
//   THINK  rata-rata jeda antar-jawaban dalam detik, default 30
import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

const BASE = __ENV.BASE || 'http://127.0.0.1:13060';
const PASS = __ENV.LT_PASS;
const VUS = Number(__ENV.VUS || 200);
const THINK = Number(__ENV.THINK || 30);

const users = new SharedArray('users', () => JSON.parse(open('./users.json')).users);

export const options = {
    // Naik bertahap supaya terlihat di jumlah siswa berapa server mulai lambat.
    stages: [
        { duration: '1m', target: Math.round(VUS * 0.25) },
        { duration: '2m', target: Math.round(VUS * 0.5) },
        { duration: '2m', target: Math.round(VUS * 0.75) },
        { duration: '3m', target: VUS },
        { duration: '30s', target: 0 },
    ],
    thresholds: {
        http_req_duration: ['p(95)<1000'], // 95% request di bawah 1 detik
        http_req_failed: ['rate<0.01'], // error di bawah 1%
    },
};

// Lewat tunnel http, cookie "Secure" tidak akan dikirim balik oleh cookie jar k6,
// jadi cookie disimpan manual per siswa (VU).
const jar = {};
const noJar = new http.CookieJar();

function headers(extra = {}) {
    const h = {
        'User-Agent': 'tka-loadtest',
        Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '),
        ...extra,
    };
    if (BASE.startsWith('http://')) {
        h.Host = 'tka.lanasa.web.id';
        h['X-Forwarded-Proto'] = 'https';
    }
    if (jar['XSRF-TOKEN']) h['X-XSRF-TOKEN'] = decodeURIComponent(jar['XSRF-TOKEN']);
    return h;
}

function req(method, path, body = null, extra = {}, tags = {}) {
    const res = http.request(method, BASE + path, body, { headers: headers(extra), redirects: 0, jar: noJar, tags });
    for (const [name, list] of Object.entries(res.cookies)) jar[name] = list[0].value;
    return res;
}

let user = null;

export default function () {
    // Login sekali per siswa, di iterasi pertama.
    if (!user) {
        user = users[(__VU - 1) % users.length];
        req('GET', '/login', null, {}, { name: 'GET /login' });
        const res = req('POST', '/login', JSON.stringify({ email: user.email, password: PASS }), {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            Accept: 'text/html',
        }, { name: 'POST /login' });
        check(res, { 'login berhasil': (r) => [302, 303, 409].includes(r.status) });
        const page = req('GET', `/ujian/${user.attempt}`, null, {}, { name: 'GET /ujian' });
        check(page, { 'halaman ujian terbuka': (r) => r.status === 200 });
        sleep(Math.random() * THINK);
    }

    // Simpan satu jawaban acak, seperti autosave saat siswa memilih opsi.
    const [questionId, optionIds] = user.questions[Math.floor(Math.random() * user.questions.length)];
    const res = req('PUT', `/ujian/${user.attempt}/sesi/${user.section}/jawaban`, JSON.stringify({
        question_id: questionId,
        option_ids: [optionIds[Math.floor(Math.random() * optionIds.length)]],
        flagged: false,
    }), {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
    }, { name: 'PUT jawaban' });
    check(res, { 'jawaban tersimpan': (r) => r.status >= 200 && r.status < 300 });

    // Jeda seperti siswa membaca soal: 0.5x – 1.5x THINK.
    sleep(THINK * (0.5 + Math.random()));
}

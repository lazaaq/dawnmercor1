import { ArrowRightIcon, ChartIcon, ClockIcon, SchoolIcon, TrophyIcon } from '@/Components/Icons';
import PublicLayout from '@/Layouts/PublicLayout';
import KnowIllus from '@/images/illus-knowledge.png';
import LearningIllus from '@/images/learning-bro.png';
import { Head, Link } from '@inertiajs/react';

const features = [
    { icon: ClockIcon, title: 'Timer per mapel', text: 'Setiap mata pelajaran punya durasi sendiri, persis seperti format sesi TKA. Waktu dihitung di server, jadi adil dan tidak bisa diakali.' },
    { icon: TrophyIcon, title: 'Ranking siswa', text: 'Lihat posisimu dibanding peserta lain di setiap tryout, jadi kamu tahu seberapa siap menghadapi TKA.' },
    { icon: ChartIcon, title: 'Nilai per mapel', text: 'Lihat skor 0–100 untuk tiap mapel wajib dan pilihan, jumlah benar/salah/kosong, plus grafik perkembangan.' },
    { icon: SchoolIcon, title: 'Bersama sekolahmu', text: 'Ikuti tryout dengan token dari sekolah, lalu pelajari pembahasan setiap soal setelah tryout selesai.' },
];

const faqs = [
    { q: 'Apa itu TKA?', a: 'Tes Kemampuan Akademik (TKA) adalah asesmen untuk mengukur capaian akademik murid pada mata pelajaran tertentu. TKA tersedia untuk jenjang SD, SMP, dan SMA. Mapel yang diujikan menyesuaikan jenjang, misalnya Bahasa Indonesia dan Matematika, ditambah mapel pilihan di jenjang SMA.' },
    { q: 'Apakah ada mapel pilihan?', a: 'Ada untuk jenjang SMA: di setiap paket tryout kamu memilih 2 mata pelajaran pilihan sesuai minat atau rencana studi lanjut. Jenjang SD dan SMP langsung mengerjakan semua mapel di paket.' },
    { q: 'Apakah jawaban hilang kalau koneksi terputus?', a: 'Tidak. Setiap jawaban tersimpan otomatis ke server. Buka kembali tryout untuk melanjutkan selama waktu sesi masih tersisa.' },
    { q: 'Apakah tryout ini resmi?', a: 'Bukan. Ini platform latihan mandiri yang menyimulasikan format TKA agar kamu lebih siap.' },
];

export default function Welcome({ auth, subjects = [], packageCount = 0 }) {
    const mandatory = subjects.filter((s) => s.is_mandatory);
    const electives = subjects.filter((s) => !s.is_mandatory);
    const ctaHref = auth.user ? auth.home ?? route('dashboard') : route('participant.enter');

    return (
        <PublicLayout>
            <Head title="Tryout TKA Online" />

            <section className="relative isolate overflow-hidden rounded-b-[48px] bg-[#06233d] px-4 pb-28 pt-40 md:px-14 lg:px-24 xl:px-32">
                <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_18%,_rgba(42,138,201,0.55),_transparent_42%),radial-gradient(circle_at_88%_8%,_rgba(127,208,240,0.35),_transparent_32%),radial-gradient(circle_at_70%_100%,_rgba(212,175,95,0.18),_transparent_40%),linear-gradient(160deg,_#041a2e_0%,_#0a3459_55%,_#0f4f82_100%)]" />
                <div className="absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
                <div className="absolute left-[-120px] top-24 -z-10 h-72 w-72 rounded-full bg-[#2a8ac9]/40 blur-3xl" />
                <div className="absolute bottom-[-80px] right-[-60px] -z-10 h-80 w-80 rounded-full bg-[#7fd0f0]/20 blur-3xl" />

                <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-sky-100 shadow-sm backdrop-blur">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                            {packageCount ? `${packageCount} paket tryout TKA tersedia` : 'Paket tryout TKA segera hadir'}
                        </div>
                        <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-white md:text-6xl">
                            Aplikasi Tryout{' '}
                            <span className="bg-gradient-to-r from-[#7fd0f0] via-[#bfe8ff] to-[#f3d48a] bg-clip-text text-transparent">TKA Nurul Fikri</span>
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-8 text-sky-100/80 md:text-lg">
                            Latihan Tes Kemampuan Akademik online untuk siswa SD, SMP, dan SMA. Kerjakan 3 mapel wajib + 2 mapel pilihan dengan timer per sesi, lalu dapatkan nilai per mapel, pembahasan, dan analisis hasil agar kamu tahu harus belajar apa berikutnya.
                        </p>
                        <div className="mt-10 flex flex-wrap gap-3">
                            <Link
                                href={ctaHref}
                                className="inline-flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-[#0a3459] shadow-[0_18px_40px_rgba(0,0,0,0.3)] transition hover:bg-sky-50"
                            >
                                Masuk Ujian
                                <ArrowRightIcon />
                            </Link>
                            <a href="#tentang" className="inline-flex items-center rounded-2xl border border-white/25 bg-white/5 px-6 py-4 text-sm font-semibold text-white backdrop-blur transition hover:border-white/50 hover:bg-white/10">
                                Pelajari format TKA
                            </a>
                        </div>
                    </div>

                    <div className="rounded-[34px] border border-white/15 bg-white/10 p-4 shadow-[0_30px_90px_rgba(0,0,0,0.35)] backdrop-blur">
                        <div className="rounded-[28px] bg-white/95 p-4 shadow-2xl">
                            <img src={KnowIllus} alt="Ilustrasi belajar" className="h-[260px] w-full rounded-[22px] bg-[#eef7ff] object-contain px-4 py-3 md:h-[360px]" />
                        </div>
                    </div>
                </div>
            </section>

            <section id="tentang" className="scroll-mt-28 px-4 py-16 md:px-14 lg:px-24 xl:px-32">
                <div className="grid items-center gap-10 rounded-[36px] border border-slate-200 bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.06)] lg:grid-cols-[0.9fr_1.1fr] lg:p-12">
                    <img src={LearningIllus} alt="Ilustrasi TKA" className="mx-auto h-[280px] object-contain" />
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Tentang TKA</p>
                        <h2 className="mt-4 text-3xl font-semibold text-slate-950 md:text-4xl">Siap TKA bersama Bimbel Nurul Fikri.</h2>
                        <p className="mt-5 text-base leading-8 text-slate-600">
                            TKA diselenggarakan untuk jenjang SD, SMP, dan SMA. Bimbel Nurul Fikri menyiapkan tryout ini supaya kamu bisa berlatih dengan alur yang sama seperti hari H: kerjakan sesi mapel satu per satu dengan timer masing-masing, lalu pelajari nilai dan pembahasan yang disusun oleh tim pengajar Nurul Fikri.
                        </p>
                    </div>
                </div>
            </section>

            <section id="fitur" className="scroll-mt-28 px-4 py-16 md:px-14 lg:px-24 xl:px-32">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Fitur</p>
                <h2 className="mt-4 max-w-2xl text-3xl font-semibold text-slate-950 md:text-4xl">Semua yang kamu butuhkan untuk latihan TKA.</h2>
                <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                    {features.map((f) => (
                        <div key={f.title} className="group rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(42,138,201,0.12)]">
                            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef8ff] text-curious-blue">
                                <f.icon className="h-6 w-6" />
                            </span>
                            <h3 className="mt-5 text-lg font-semibold text-slate-950">{f.title}</h3>
                            <p className="mt-3 text-sm leading-7 text-slate-600">{f.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section id="mapel" className="scroll-mt-28 px-4 py-16 md:px-14 lg:px-24 xl:px-32">
                <div className="rounded-[36px] border border-slate-200 bg-[linear-gradient(145deg,#f8fcff_0%,#eaf6ff_100%)] p-8 lg:p-12">
                    <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Mata Pelajaran</p>
                    <h2 className="mt-4 text-3xl font-semibold text-slate-950">Mapel yang diujikan</h2>
                    <p className="mt-8 text-sm font-semibold text-slate-900">
                        Wajib <span className="font-normal text-slate-500">· dikerjakan semua peserta</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                        {mandatory.map((s) => (
                            <span key={s.name} className="rounded-2xl bg-curious-blue px-4 py-2.5 text-sm font-semibold text-white">
                                {s.name}
                            </span>
                        ))}
                    </div>
                    <p className="mt-8 text-sm font-semibold text-slate-900">
                        Pilihan <span className="font-normal text-slate-500">· pilih 2 sesuai minat (jenjang SMA)</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                        {electives.map((s) => (
                            <span key={s.name} className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">
                                {s.name}
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            <section id="faq" className="scroll-mt-28 px-4 py-16 md:px-14 lg:px-24 xl:px-32">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">FAQ</p>
                <h2 className="mt-4 text-3xl font-semibold text-slate-950">Pertanyaan yang sering diajukan</h2>
                <div className="mt-8 grid gap-4">
                    {faqs.map((f) => (
                        <details key={f.q} className="group rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm open:shadow-[0_20px_50px_rgba(42,138,201,0.1)]">
                            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-900">
                                {f.q}
                                <span className="text-curious-blue transition group-open:rotate-45">+</span>
                            </summary>
                            <p className="mt-4 text-sm leading-7 text-slate-600">{f.a}</p>
                        </details>
                    ))}
                </div>

                <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-[32px] bg-slate-950 p-8 text-white md:flex-row md:items-center lg:p-10">
                    <div>
                        <h3 className="text-2xl font-semibold">Siap mencoba tryout pertamamu?</h3>
                        <p className="mt-2 text-white/70">Gratis, langsung dapat nilai & pembahasan.</p>
                    </div>
                    <Link href={ctaHref} className="inline-flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-slate-950 transition hover:bg-slate-100">
                        Mulai Sekarang <ArrowRightIcon />
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}

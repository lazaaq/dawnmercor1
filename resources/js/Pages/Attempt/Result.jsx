import { ArrowRightIcon, CheckIcon } from '@/Components/Icons';
import TryoutLayout from '@/Layouts/TryoutLayout';
import CompletedIllus from '@/images/completed-pana.png';
import { formatDate, formatDuration, formatScore, scoreTone } from '@/utils/format';
import { Link, router } from '@inertiajs/react';

export default function Result({ attempt, tryout, participant, sections = [] }) {
    const correct = sections.reduce((n, s) => n + s.correct, 0);
    const total = sections.reduce((n, s) => n + s.correct + s.wrong + s.blank, 0);
    const weakest = [...sections].sort((a, b) => a.score - b.score)[0];

    return (
        <TryoutLayout
            title={`Hasil ${tryout.title}`}
            headerLeft={<p className="truncate text-sm font-bold text-slate-900">{tryout.title}</p>}
            headerRight={
                <button
                    type="button"
                    onClick={() => router.post(route('participant.leave'))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    Selesai & keluar
                </button>
            }
        >
            <section className="mx-auto max-w-6xl pb-14">

                <div className="grid items-center gap-8 rounded-[36px] border border-slate-200 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.06)] md:p-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Tryout selesai</p>
                        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">{tryout.title}</h1>
                        <p className="mt-3 text-sm text-slate-500">
                            {participant.name} · {participant.number}
                            <br />
                            Selesai {formatDate(attempt.finished_at)} · durasi {formatDuration(attempt.duration_seconds)}
                        </p>

                        <div className="mt-8 grid gap-4 sm:grid-cols-2">
                            <div className="rounded-[28px] bg-[linear-gradient(135deg,#0f4f82_0%,#2a8ac9_48%,#7fd0f0_100%)] p-6 text-white shadow-[0_20px_50px_rgba(42,138,201,0.25)]">
                                <p className="text-sm text-white/75">Nilai rata-rata</p>
                                <p className="mt-2 text-5xl font-bold">{formatScore(attempt.score)}</p>
                                <p className="mt-2 text-xs text-white/70">Skala 0–100</p>
                            </div>
                            <div className="rounded-[28px] border border-emerald-200 bg-emerald-50 p-6 text-emerald-800">
                                <p className="flex items-center gap-2 text-sm">
                                    <CheckIcon /> Jawaban benar
                                </p>
                                <p className="mt-2 text-5xl font-bold">{correct}</p>
                                <p className="mt-2 text-xs">dari {total} soal</p>
                            </div>
                        </div>

                    </div>
                    <img src={CompletedIllus} alt="Tryout selesai" className="mx-auto h-[280px] object-contain" />
                </div>

                <h2 className="mt-12 text-2xl font-semibold text-slate-950">Nilai per mata pelajaran</h2>
                {weakest && weakest.score < 70 && (
                    <p className="mt-2 text-sm text-slate-600">
                        Fokus berikutnya: <span className="font-semibold text-rose-600">{weakest.name}</span> — baca pembahasannya untuk memperbaiki konsep.
                    </p>
                )}

                <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {sections.map((s) => {
                        const total = s.correct + s.wrong + s.blank || 1;
                        return (
                            <div key={s.id} className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(42,138,201,0.12)]">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase ${s.is_mandatory ? 'bg-[#eef8ff] text-curious-blue' : 'bg-violet-50 text-violet-600'}`}>
                                            {s.is_mandatory ? 'Wajib' : 'Pilihan'}
                                        </span>
                                        <h3 className="mt-2 text-lg font-semibold text-slate-900">{s.name}</h3>
                                    </div>
                                    <p className={`text-3xl font-bold ${scoreTone(s.score)}`}>{formatScore(s.score)}</p>
                                </div>
                                <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                                    <div className="bg-emerald-500" style={{ width: `${(s.correct / total) * 100}%` }} />
                                    <div className="bg-rose-400" style={{ width: `${(s.wrong / total) * 100}%` }} />
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                                    <div className="rounded-xl bg-emerald-50 py-2 text-emerald-700"><p className="text-lg font-bold">{s.correct}</p>Benar</div>
                                    <div className="rounded-xl bg-rose-50 py-2 text-rose-600"><p className="text-lg font-bold">{s.wrong}</p>Salah</div>
                                    <div className="rounded-xl bg-slate-50 py-2 text-slate-500"><p className="text-lg font-bold">{s.blank}</p>Kosong</div>
                                </div>
                                <Link href={route('attempts.review', [attempt.id, s.id])} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-curious-blue/30 py-2.5 text-sm font-semibold text-curious-blue transition hover:bg-curious-blue hover:text-white">
                                    Lihat pembahasan <ArrowRightIcon />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            </section>
        </TryoutLayout>
    );
}

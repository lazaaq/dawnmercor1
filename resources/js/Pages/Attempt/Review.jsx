import { ChevronIcon } from '@/Components/Icons';
import TryoutLayout from '@/Layouts/TryoutLayout';
import { formatScore } from '@/utils/format';
import { Link } from '@inertiajs/react';
import { useState } from 'react';

const statusOf = (q) => (!q.selected.length ? 'blank' : q.is_correct ? 'correct' : 'wrong');
const statusClass = {
    correct: 'border-emerald-500 bg-emerald-500 text-white',
    wrong: 'border-rose-500 bg-rose-500 text-white',
    blank: 'border-slate-200 bg-white text-slate-500',
};

export default function Review({ attempt, tryout, section, sections = [], questions = [] }) {
    const [active, setActive] = useState(1);
    const q = questions.find((x) => x.no === active) ?? questions[0];
    const status = q ? statusOf(q) : 'blank';

    return (
        <TryoutLayout
            title={`Pembahasan ${section.name}`}
            headerLeft={<p className="truncate text-sm font-bold text-slate-900">{tryout.title}</p>}
            headerRight={
                <Link
                    href={route('attempts.result', attempt.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    <ChevronIcon direction="left" className="h-4 w-4" /> Kembali ke hasil
                </Link>
            }
        >
            <section className="mx-auto max-w-6xl pb-14">

                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Pembahasan</p>
                        <h1 className="mt-3 text-3xl font-semibold text-slate-950">{section.name}</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {tryout.title} · nilai {formatScore(section.score)}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {sections.map((s) => (
                            <Link
                                key={s.id}
                                href={route('attempts.review', [attempt.id, s.id])}
                                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${s.id === section.id ? 'bg-curious-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-curious-blue'}`}
                            >
                                {s.name}
                            </Link>
                        ))}
                    </div>
                </div>

                {q && (
                    <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_300px]">
                        <div className="order-2 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm md:p-8 xl:order-1">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-xl font-bold text-slate-900 md:text-2xl">Soal {q.no}</p>
                                <span
                                    className={`rounded-xl px-3 py-1 text-sm font-semibold ${
                                        status === 'correct' ? 'bg-emerald-50 text-emerald-700' : status === 'wrong' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {status === 'correct' ? 'Benar' : status === 'wrong' ? 'Salah' : 'Tidak dijawab'}
                                </span>
                            </div>

                            {q.stimulus && <div className="soal-content mt-6 rounded-2xl border border-slate-100 bg-[#f8fbff] p-5 text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: q.stimulus }} />}
                            <div className="soal-content mt-6 rounded-2xl border border-slate-100 bg-[#fafcff] p-5 text-base font-medium leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: q.body }} />

                            <div className="mt-6 grid gap-3">
                                {q.options.map((o, i) => {
                                    const chosen = q.selected.includes(o.id);
                                    const tone = o.is_correct
                                        ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                                        : chosen
                                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                                          : 'border-slate-200 bg-white text-slate-700';
                                    return (
                                        <div key={o.id} className={`flex items-start rounded-2xl border px-5 py-4 ${tone}`}>
                                            <span className="mr-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/70 text-sm font-bold">{String.fromCharCode(65 + i)}</span>
                                            <span className="mt-1 flex-1">
                                                <span className="soal-content block" dangerouslySetInnerHTML={{ __html: o.body }} />
                                                {(o.is_correct || chosen) && (
                                                    <span className="mt-2 flex flex-wrap gap-1.5">
                                                        {o.is_correct && <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white">Kunci</span>}
                                                        {chosen && <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-bold text-white">Jawabanmu</span>}
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {q.explanation && (
                                <div className="mt-8 rounded-2xl border border-curious-blue/20 bg-[#eef8ff] p-5">
                                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-curious-blue">Pembahasan</p>
                                    <div className="soal-content mt-3 text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: q.explanation }} />
                                </div>
                            )}

                            <div className="mt-8 flex justify-between border-t border-slate-100 pt-6">
                                <button className="inline-flex h-11 items-center rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-700 disabled:opacity-50" disabled={active === 1} onClick={() => setActive(active - 1)}>
                                    &laquo; Sebelumnya
                                </button>
                                <button className="inline-flex h-11 items-center rounded-xl bg-curious-blue px-5 text-sm font-bold text-white disabled:opacity-50" disabled={active === questions.length} onClick={() => setActive(active + 1)}>
                                    Selanjutnya &raquo;
                                </button>
                            </div>
                        </div>

                        <div className="order-1 h-fit rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm xl:sticky xl:top-8 xl:order-2">
                            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-curious-blue">Navigasi Soal</p>
                            <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-10 xl:grid-cols-4">
                                {questions.map((x) => (
                                    <button
                                        key={x.id}
                                        onClick={() => setActive(x.no)}
                                        className={`h-12 rounded-2xl border text-base font-bold transition ${statusClass[statusOf(x)]} ${active === x.no ? 'scale-105 ring-4 ring-curious-blue/30' : ''}`}
                                    >
                                        {x.no}
                                    </button>
                                ))}
                            </div>
                            <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-500">
                                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-500" /> Benar</span>
                                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-rose-500" /> Salah</span>
                                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-slate-300" /> Kosong</span>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        </TryoutLayout>
    );
}

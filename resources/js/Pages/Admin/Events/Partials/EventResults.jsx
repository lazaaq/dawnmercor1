import { DownloadIcon } from '@/Components/Icons';
import TextInput from '@/Components/TextInput';
import { formatScore, scoreTone } from '@/utils/format';
import { btnPrimary, card } from '@/utils/ui';
import { useMemo, useState } from 'react';

const medal = ['bg-amber-400 text-white', 'bg-slate-400 text-white', 'bg-orange-400 text-white'];

function Stat({ label, value, hint, tone = '' }) {
    return (
        <div className={`${card} p-5`}>
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className={`mt-1 text-3xl font-bold tracking-tight ${tone || 'text-slate-950'}`}>{value}</p>
            {hint && <p className="mt-1 text-sm text-slate-400">{hint}</p>}
        </div>
    );
}

/** Hasil & ranking peserta satu event: ringkasan nilai, rata-rata per mapel, dan tabel ranking. */
export default function EventResults({ event, subjects = [], rows = [] }) {
    const [query, setQuery] = useState('');
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? rows.filter((r) => `${r.name} ${r.number}`.toLowerCase().includes(q)) : rows;
    }, [rows, query]);

    const finished = rows.filter((r) => r.status === 'finished');
    const average = finished.length ? finished.reduce((n, r) => n + Number(r.score), 0) / finished.length : null;
    const best = finished.length ? Math.max(...finished.map((r) => Number(r.score))) : null;

    // Rata-rata tiap mapel untuk peserta yang sudah selesai.
    const subjectAvg = subjects.map((s) => {
        const vals = finished.map((r) => r.scores[s]).filter((v) => v !== null && v !== undefined);
        return { name: s, avg: vals.length ? vals.reduce((a, b) => a + Number(b), 0) / vals.length : null };
    });

    return (
        <section id="hasil" className="mt-10 scroll-mt-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Hasil & ranking peserta</h2>
                    <p className="mt-1 text-[15px] text-slate-500">Nilai per mapel tiap siswa yang memakai token event ini.</p>
                </div>
                <a href={route('admin.events.export', event.slug)} className={btnPrimary}>
                    <DownloadIcon /> Ekspor CSV
                </a>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label="Selesai / memakai token" value={`${finished.length} / ${rows.length}`} hint={`kapasitas ${event.capacity}`} />
                <Stat label="Rata-rata nilai" value={formatScore(average)} tone={scoreTone(average)} />
                <Stat label="Nilai tertinggi" value={formatScore(best)} tone={scoreTone(best)} />
                <Stat label="Masih mengerjakan" value={rows.length - finished.length} />
            </div>

            {finished.length > 0 && subjects.length > 0 && (
                <div className={`${card} mt-4 p-5`}>
                    <p className="text-sm font-semibold text-slate-900">Rata-rata per mapel</p>
                    <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                        {subjectAvg.map((s) => (
                            <div key={s.name}>
                                <div className="flex items-center justify-between text-[15px]">
                                    <span className="text-slate-700">{s.name}</span>
                                    <span className={`font-bold ${scoreTone(s.avg)}`}>{formatScore(s.avg)}</span>
                                </div>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                    <div className="h-full rounded-full bg-curious-blue" style={{ width: `${s.avg ?? 0}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className={`${card} mt-6 overflow-hidden`}>
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <h2 className="text-lg font-semibold text-slate-950">Ranking peserta</h2>
                    <div className="w-full sm:w-80">
                        <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama / nomor peserta" className="!rounded-xl !py-2.5" />
                    </div>
                </div>

                {rows.length === 0 ? (
                    <p className="border-t border-slate-100 px-5 py-6 text-[15px] text-slate-500">Belum ada siswa yang memakai token event ini.</p>
                ) : (
                    <div className="overflow-x-auto border-t border-slate-100">
                        <table className="w-full text-left text-base" style={{ minWidth: 600 + subjects.length * 120 }}>
                            <thead className="bg-slate-50 text-[13px] uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">#</th>
                                    <th className="px-5 py-3 font-semibold">Siswa</th>
                                    {subjects.map((s) => (
                                        <th key={s} className="px-3 py-3 text-right font-semibold normal-case tracking-normal">
                                            {s}
                                        </th>
                                    ))}
                                    <th className="px-5 py-3 text-right font-semibold">Nilai akhir</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filtered.map((r) => (
                                    <tr key={r.id}>
                                        <td className="px-5 py-3">
                                            {r.rank ? (
                                                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold ${medal[r.rank - 1] ?? 'bg-slate-100 text-slate-600'}`}>
                                                    {r.rank}
                                                </span>
                                            ) : (
                                                <span className="text-slate-300">–</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="font-semibold text-slate-900">{r.name}</p>
                                            <p className="text-sm text-slate-500">
                                                    <span className="font-mono tracking-wider">{r.number}</span>
                                                    {r.reentries > 0 && (
                                                        <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 font-sans text-xs font-semibold text-amber-700" title="Nomor ini dipakai masuk lagi (pindah perangkat / sesi berakhir)">
                                                            masuk ulang {r.reentries}×
                                                        </span>
                                                    )}
                                                </p>
                                        </td>
                                        {subjects.map((s) => (
                                            <td key={s} className={`px-3 py-3 text-right ${s in r.scores ? scoreTone(r.scores[s]) : ''}`}>
                                                {s in r.scores ? formatScore(r.scores[s]) : <span className="text-slate-300">–</span>}
                                            </td>
                                        ))}
                                        <td className="px-5 py-3 text-right">
                                            {r.status === 'finished' ? (
                                                <span className={`text-lg font-bold ${scoreTone(r.score)}`}>{formatScore(r.score)}</span>
                                            ) : (
                                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-sm font-semibold text-amber-700">Mengerjakan</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}

import Breadcrumbs from '@/Components/Breadcrumbs';
import EventStatusBadge from '@/Components/EventStatusBadge';
import { DownloadIcon, UsersIcon } from '@/Components/Icons';
import QuotaBar from '@/Components/QuotaBar';
import SectionHeading from '@/Components/SectionHeading';
import TextInput from '@/Components/TextInput';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDate, formatScore, scoreTone } from '@/utils/format';
import { btnSecondary } from '@/utils/ui';
import { Head, Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';

const medal = ['bg-amber-400 text-white', 'bg-slate-400 text-white', 'bg-orange-400 text-white'];

export default function Event({ school, event, used = 0, subjects = [], rows = [] }) {
    const [query, setQuery] = useState('');
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? rows.filter((r) => `${r.name} ${r.number}`.toLowerCase().includes(q)) : rows;
    }, [rows, query]);

    const finished = rows.filter((r) => r.status === 'finished');
    const average = finished.length ? finished.reduce((n, r) => n + Number(r.score), 0) / finished.length : null;

    return (
        <AuthenticatedLayout>
            <Head title={`Hasil ${event.name}`} />

            <section className="pb-14 pt-6">
                <Breadcrumbs className="mb-8" items={[{ label: 'Dashboard Sekolah', href: route('school.dashboard') }, { label: event.name }]} />

                <div className="flex flex-wrap items-end justify-between gap-6">
                    <SectionHeading eyebrow={school.name} title={event.name} description={`${formatDate(event.starts_at)} – ${formatDate(event.ends_at)}`} />
                    <div className="flex items-center gap-3">
                        <EventStatusBadge status={event.status} />
                        <Link href={route('school.events.cards', event.slug)} className={btnSecondary}>
                            <UsersIcon className="h-4 w-4" /> Kartu peserta
                        </Link>
                        <a
                            href={route('school.events.export', event.slug)}
                            className="inline-flex items-center gap-2 rounded-2xl bg-curious-blue px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700"
                        >
                            <DownloadIcon /> Ekspor CSV
                        </a>
                    </div>
                </div>

                <div className="mt-8 grid gap-5 md:grid-cols-3">
                    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Token</p>
                        <p className="mt-2 whitespace-nowrap font-mono text-xl font-bold tracking-[0.08em] text-slate-950">{event.code}</p>
                        <div className="mt-4">
                            <QuotaBar used={used} quota={event.capacity} />
                            <p className="mt-1 text-[11px] text-slate-400">
                                {event.quota} siswa + {event.proctor_quota} pengawas
                            </p>
                        </div>
                    </div>
                    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Selesai / mengerjakan</p>
                        <p className="mt-2 text-4xl font-semibold text-slate-950">
                            {finished.length} <span className="text-lg text-slate-400">/ {rows.length - finished.length}</span>
                        </p>
                    </div>
                    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                        <p className="text-sm text-slate-500">Rata-rata nilai sekolah</p>
                        <p className={`mt-2 text-4xl font-semibold ${scoreTone(average)}`}>{formatScore(average)}</p>
                    </div>
                </div>

                <div className="mt-8 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 className="text-xl font-semibold text-slate-950">Ranking internal sekolah</h2>
                        <div className="w-full sm:w-72">
                            <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama / nomor peserta" className="!py-2.5" />
                        </div>
                    </div>

                    {rows.length === 0 ? (
                        <p className="mt-6 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                            Belum ada siswa yang memakai token ini.
                        </p>
                    ) : (
                        <div className="mt-6 overflow-x-auto">
                            <table className="w-full text-left text-sm" style={{ minWidth: 560 + subjects.length * 110 }}>
                                <thead className="text-xs uppercase tracking-[0.1em] text-slate-400">
                                    <tr>
                                        <th className="pb-3 pr-3 font-semibold">#</th>
                                        <th className="pb-3 pr-3 font-semibold">Siswa</th>
                                        {subjects.map((s) => (
                                            <th key={s} className="pb-3 pr-3 text-right font-semibold normal-case tracking-normal">
                                                {s}
                                            </th>
                                        ))}
                                        <th className="pb-3 text-right font-semibold">Nilai akhir</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filtered.map((r) => (
                                        <tr key={r.id}>
                                            <td className="py-3 pr-3">
                                                {r.rank ? (
                                                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold ${medal[r.rank - 1] ?? 'bg-slate-100 text-slate-600'}`}>
                                                        {r.rank}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-300">–</span>
                                                )}
                                            </td>
                                            <td className="py-3 pr-3">
                                                <p className="font-semibold text-slate-900">{r.name}</p>
                                                <p className="text-xs text-slate-500">
                                                    <span className="font-mono tracking-wider">{r.number}</span>
                                                    {r.reentries > 0 && (
                                                        <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 font-sans text-xs font-semibold text-amber-700" title="Nomor ini dipakai masuk lagi (pindah perangkat / sesi berakhir)">
                                                            masuk ulang {r.reentries}×
                                                        </span>
                                                    )}
                                                </p>
                                            </td>
                                            {subjects.map((s) => (
                                                <td key={s} className="py-3 pr-3 text-right text-slate-700">
                                                    {s in r.scores ? formatScore(r.scores[s]) : <span className="text-slate-300">–</span>}
                                                </td>
                                            ))}
                                            <td className="py-3 text-right">
                                                {r.status === 'finished' ? (
                                                    <span className={`text-base font-bold ${scoreTone(r.score)}`}>{formatScore(r.score)}</span>
                                                ) : (
                                                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Mengerjakan</span>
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
        </AuthenticatedLayout>
    );
}

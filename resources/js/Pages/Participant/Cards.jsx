import { ChevronIcon } from '@/Components/Icons';
import { formatDate } from '@/utils/format';
import { btnPrimary, btnSecondary } from '@/utils/ui';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

const statusLabel = {
    unused: ['Belum dipakai', 'bg-slate-100 text-slate-500'],
    waiting: ['Ruang tunggu', 'bg-sky-50 text-sky-700'],
    in_progress: ['Mengerjakan', 'bg-amber-50 text-amber-700'],
    finished: ['Selesai', 'bg-emerald-50 text-emerald-700'],
};

/** Kartu nomor peserta siap cetak (A4, 3 kolom). Dipakai superadmin dan operator sekolah. */
export default function Cards({ event, participants = [], entryUrl, back }) {
    const [onlyUnused, setOnlyUnused] = useState(false);
    const shown = onlyUnused ? participants.filter((p) => p.status === 'unused') : participants;
    const host = entryUrl.replace(/^https?:\/\//, '');

    return (
        <div className="min-h-screen bg-[#f4f9fd] font-poppins text-slate-900 print:bg-white">
            <Head title={`Kartu peserta ${event.name}`} />

            <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur print:hidden md:px-8">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link
                            href={back}
                            title="Kembali"
                            aria-label="Kembali"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-curious-blue hover:text-curious-blue"
                        >
                            <ChevronIcon direction="left" className="h-5 w-5" />
                        </Link>
                        <div className="min-w-0">
                            <p className="truncate text-lg font-semibold text-slate-950">Kartu peserta · {event.name}</p>
                            <p className="text-sm text-slate-500">
                                {event.school} · {participants.length} nomor · {participants.filter((p) => p.status !== 'unused').length} sudah dipakai
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input type="checkbox" checked={onlyUnused} onChange={(e) => setOnlyUnused(e.target.checked)} className="rounded border-slate-300 text-curious-blue" />
                            Hanya yang belum dipakai
                        </label>
                        <button type="button" onClick={() => window.print()} className={btnPrimary}>
                            Cetak
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-6 print:max-w-none print:p-0 md:px-8">
                <p className="mb-4 text-sm text-slate-500 print:hidden">
                    Bagikan satu kartu ke setiap siswa. Siswa membuka <span className="font-semibold text-slate-700">{host}</span>, mengisi nama + nomor peserta, lalu menunggu token
                    dari pengawas. Satu nomor hanya untuk satu siswa.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-0">
                    {shown.map((p) => (
                        <div key={p.number} className="break-inside-avoid rounded-2xl border border-slate-300 bg-white p-4 print:rounded-none print:border-dashed">
                            <div className="flex items-start justify-between gap-2">
                                <p className="text-[11px] font-semibold uppercase leading-4 tracking-wider text-slate-500">
                                    {event.school}
                                    <br />
                                    <span className="normal-case tracking-normal text-slate-700">{event.name}</span>
                                </p>
                                <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold print:hidden ${statusLabel[p.status][1]}`}>{statusLabel[p.status][0]}</span>
                            </div>
                            <p className="mt-3 text-[11px] uppercase tracking-wider text-slate-400">Nomor peserta</p>
                            <p className="font-mono text-3xl font-bold tracking-[0.15em] text-slate-950">{p.number}</p>
                            <p className="mt-3 border-b border-dotted border-slate-400 pb-1 text-sm text-slate-700">Nama: {p.name ?? ''}</p>
                            <p className="mt-3 text-[11px] leading-4 text-slate-500">
                                Masuk di <span className="font-semibold text-slate-700">{host}</span> · {formatDate(event.starts_at)}
                            </p>
                        </div>
                    ))}
                </div>
                {shown.length === 0 && <p className="text-slate-500">Tidak ada nomor peserta.</p>}
            </main>
        </div>
    );
}

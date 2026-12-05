import PageHeader from '@/Components/Admin/PageHeader';
import EventStatusBadge from '@/Components/EventStatusBadge';
import { PencilIcon, PlusIcon } from '@/Components/Icons';
import Modal from '@/Components/Modal';
import TokenTimer from '@/Components/TokenTimer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { btnPrimary, btnSecondary, card } from '@/utils/ui';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import EventForm from '../Events/Partials/EventForm';

const actionBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-curious-blue hover:text-curious-blue';

/** Detail sekolah: satu tabel berisi semua event & token sekolah (akan datang, berlangsung, dan selesai). */
export default function Edit({ school, events = [], tryouts = [] }) {
    const [creating, setCreating] = useState(false);

    return (
        <AuthenticatedLayout>
            <Head title={school.name} />

            <section className="pb-14">
                <PageHeader
                    breadcrumbs={[{ label: 'Sekolah', href: route('admin.schools.index') }, { label: school.name }]}
                    back={route('admin.schools.index')}
                    backLabel="Kembali ke daftar sekolah"
                    eyebrow="Detail sekolah"
                    title={school.name}
                    description="Event dan token tryout sekolah ini."
                    actions={
                        <>
                            <Link href={route('admin.schools.settings', school.id)} className={btnSecondary}>
                                <PencilIcon /> Edit sekolah
                            </Link>
                            <button type="button" onClick={() => setCreating(true)} className={btnPrimary}>
                                <PlusIcon /> Buat event
                            </button>
                        </>
                    }
                />

                <Modal show={creating} maxWidth="3xl" onClose={() => setCreating(false)}>
                    <div className="p-6">
                        <div className="mb-1 flex items-start justify-between gap-4">
                            <h2 className="text-xl font-semibold text-slate-950">Buat event untuk {school.name}</h2>
                            <button type="button" onClick={() => setCreating(false)} className="text-slate-400 hover:text-slate-700" aria-label="Tutup">
                                ✕
                            </button>
                        </div>
                        <p className="mb-5 text-[15px] text-slate-500">Token dibuat otomatis. Kapasitas token = kuota siswa + cadangan pengawas.</p>
                        <EventForm school={school} tryouts={tryouts} onSaved={() => setCreating(false)} />
                    </div>
                </Modal>

                <section className={`${card} mt-8 overflow-hidden`}>
                    {events.length === 0 ? (
                        <p className="px-5 py-6 text-[15px] text-slate-500">
                            Belum ada event untuk sekolah ini. Klik <b>Buat event</b> untuk membuat token.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-base">
                                <thead className="bg-slate-50 text-[13px] uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Event</th>
                                        <th className="px-5 py-3 font-semibold">Timer</th>
                                        <th className="px-5 py-3 text-right font-semibold">Kuota</th>
                                        <th className="px-5 py-3 text-right font-semibold">Siswa</th>
                                        <th className="px-5 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {events.map((e) => {
                                        return (
                                            // Baris tidak bisa diklik; aksi hanya lewat tombol Peserta dan Edit.
                                            <tr key={e.id} className={e.status === 'ended' ? 'text-slate-500' : ''}>
                                                <td className="px-5 py-3">
                                                    <span className={`font-semibold ${e.status === 'ended' ? 'text-slate-600' : 'text-slate-900'}`}>{e.name}</span>
                                                    <p className="text-sm text-slate-500">{e.tryout}</p>
                                                </td>
                                                {/* Status event + hitung mundur selama event belum selesai. */}
                                                <td className="whitespace-nowrap px-5 py-3">
                                                    <EventStatusBadge status={e.status} />
                                                    {e.status !== 'ended' && (
                                                        <div className="mt-1.5">
                                                            <TokenTimer status={e.status} startsAt={e.starts_at} endsAt={e.ends_at} className="text-sm" />
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-3 text-right">
                                                    <span className="font-semibold text-slate-800">{e.quota}</span>
                                                    {e.proctor_quota > 0 && <span className="block text-sm text-slate-500">+{e.proctor_quota} pengawas</span>}
                                                </td>
                                                {/* Jumlah akun yang sudah memakai (redeem) token event ini. */}
                                                <td className="px-5 py-3 text-right font-semibold text-slate-800">{e.used}</td>
                                                <td className="px-5 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        <Link href={route('admin.events.edit', e.slug)} className={actionBtn} title="Kelola event & ranking" aria-label="Kelola event & ranking">
                                                            <PencilIcon className="h-4 w-4" />
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </section>
        </AuthenticatedLayout>
    );
}

import CredentialsModal from '@/Components/Admin/CredentialsModal';
import PageHeader from '@/Components/Admin/PageHeader';
import { PlusIcon, SchoolIcon } from '@/Components/Icons';
import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { btnPrimary, card } from '@/utils/ui';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import SchoolForm from './Partials/SchoolForm';

export default function Index({ schools = [] }) {
    const [showForm, setShowForm] = useState(false);

    return (
        <AuthenticatedLayout>
            <Head title="Sekolah" />

            <section className="pb-14">
                <PageHeader
                    eyebrow="Sekolah"
                    title="Sekolah peserta"
                    description="Event dan token setiap sekolah dikelola dari halaman detailnya."
                    actions={
                        <button type="button" onClick={() => setShowForm(true)} className={btnPrimary}>
                            <PlusIcon /> Tambah sekolah
                        </button>
                    }
                />

                <Modal show={showForm} maxWidth="2xl" onClose={() => setShowForm(false)}>
                    <div className="p-6">
                        <div className="mb-5 flex items-start justify-between gap-4">
                            <h2 className="text-xl font-semibold text-slate-950">Tambah sekolah & akun operator</h2>
                            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700" aria-label="Tutup">
                                ✕
                            </button>
                        </div>
                        <SchoolForm onSaved={() => setShowForm(false)} />
                    </div>
                </Modal>

                {/* Muncul setelah sekolah tersimpan; wajib disalin sebelum ditutup. */}
                <CredentialsModal />

                <div className={`${card} mt-8 overflow-hidden`}>
                    {schools.length === 0 ? (
                        <p className="p-8 text-center text-base text-slate-500">Belum ada sekolah.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] text-left text-base">
                                <thead className="bg-slate-50 text-[13px] uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Sekolah</th>
                                        <th className="px-4 py-3 font-semibold">Operator</th>
                                        <th className="px-4 py-3 text-right font-semibold">Event</th>
                                        <th className="px-4 py-3 text-right font-semibold">Siswa ikut</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {schools.map((s) => {
                                        const href = route('admin.schools.edit', s.id);
                                        return (
                                            // Seluruh baris (semua kolom) membuka detail sekolah.
                                            <tr key={s.id} onClick={() => router.visit(href)} className="cursor-pointer transition hover:bg-[#f4f9fd]">
                                                <td className="px-4 py-3">
                                                    <Link href={href} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef8ff] text-curious-blue">
                                                            <SchoolIcon className="h-4 w-4" />
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block font-semibold text-slate-900">{s.name}</span>
                                                            <span className="block text-[15px] text-slate-500">{[s.npsn && `NPSN ${s.npsn}`, s.city].filter(Boolean).join(' · ') || '-'}</span>
                                                        </span>
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="block text-slate-800">{s.operator?.name ?? '-'}</span>
                                                    <span className="block text-[15px] text-slate-500">{s.operator?.email}</span>
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium text-slate-800">{s.events_count}</td>
                                                <td className="px-4 py-3 text-right font-medium text-slate-800">{s.attempts_count}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

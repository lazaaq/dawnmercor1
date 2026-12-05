import ConfirmAction from '@/Components/Admin/ConfirmAction';
import CredentialsModal from '@/Components/Admin/CredentialsModal';
import PageHeader from '@/Components/Admin/PageHeader';
import { KeyIcon, TrashIcon } from '@/Components/Icons';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { card } from '@/utils/ui';
import { Head, router } from '@inertiajs/react';
import SchoolForm from './Partials/SchoolForm';

/** Pengaturan sekolah: data sekolah & operator, password operator, dan hapus sekolah. */
export default function Settings({ school, deletable }) {
    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${school.name}`} />

            <section className="pb-14">
                <PageHeader
                    breadcrumbs={[
                        { label: 'Sekolah', href: route('admin.schools.index') },
                        { label: school.name, href: route('admin.schools.edit', school.id) },
                        { label: 'Edit sekolah' },
                    ]}
                    back={route('admin.schools.edit', school.id)}
                    backLabel={`Kembali ke ${school.name}`}
                    eyebrow="Edit sekolah"
                    title={school.name}
                    description="Ubah data sekolah dan akun operator, atur ulang password, atau hapus sekolah."
                />

                {/* Muncul setelah reset password; wajib disalin sebelum ditutup. */}
                <CredentialsModal />

                <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                    <section className={`${card} p-6`}>
                        <h2 className="mb-5 text-lg font-semibold text-slate-950">Data sekolah & operator</h2>
                        <SchoolForm key={school.id} school={school} />
                    </section>

                    <div className="space-y-6">
                        <section className={`${card} p-6`}>
                            <h2 className="text-lg font-semibold text-slate-950">Password operator</h2>
                            <p className="mt-1 text-[15px] leading-7 text-slate-500">Buat password sementara baru jika operator lupa. Password lama langsung tidak berlaku.</p>
                            <ConfirmAction
                                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-curious-blue hover:text-curious-blue"
                                title="Reset password operator?"
                                message={`Password ${school.operator_email ?? 'operator'} akan diganti dengan password sementara baru.`}
                                confirmLabel="Reset password"
                                tone="primary"
                                onConfirm={() => router.post(route('admin.schools.reset-password', school.id), {}, { preserveScroll: true })}
                            >
                                <KeyIcon /> Buat password baru
                            </ConfirmAction>
                        </section>

                        <section className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6">
                            <h2 className="text-lg font-semibold text-rose-700">Hapus sekolah</h2>
                            {deletable ? (
                                <>
                                    <p className="mt-1 text-[15px] leading-7 text-rose-600">Sekolah, akun operator, dan token yang belum dipakai ikut dihapus permanen.</p>
                                    <ConfirmAction
                                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600"
                                        title={`Hapus ${school.name}?`}
                                        message="Sekolah, akun operator, dan semua tokennya akan dihapus permanen."
                                        confirmLabel="Hapus permanen"
                                        onConfirm={() => router.delete(route('admin.schools.destroy', school.id))}
                                    >
                                        <TrashIcon /> Hapus sekolah
                                    </ConfirmAction>
                                </>
                            ) : (
                                <p className="mt-1 text-[15px] leading-7 text-rose-600">Tidak bisa dihapus karena sudah ada siswa sekolah ini yang mengikuti tryout.</p>
                            )}
                        </section>
                    </div>
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

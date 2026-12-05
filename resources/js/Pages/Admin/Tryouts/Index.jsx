import InfoBadges from '@/Components/Admin/InfoBadges';
import StatusBadge from '@/Components/Admin/StatusBadge';
import { ClipboardIcon, PencilIcon, PlusIcon, UploadIcon } from '@/Components/Icons';
import SectionHeading from '@/Components/SectionHeading';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';

export default function Index({ tryouts = [] }) {
    return (
        <AuthenticatedLayout>
            <Head title="Bank Soal" />

            <section className="pb-14 pt-6">

                <div className="flex flex-wrap items-end justify-between gap-6">
                    <SectionHeading
                        eyebrow="Bank Soal"
                        title="Paket soal."
                        description="Paket baru dibuat sebagai draf berisi 3 mapel wajib. Tambahkan mapel pilihan dan soal, tandai siap dipakai, lalu pakai di event."
                    />
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href={route('admin.import.create')}
                            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-curious-blue hover:text-curious-blue"
                        >
                            <UploadIcon /> Impor JSON
                        </Link>
                        <Link
                            href={route('admin.tryouts.create')}
                            className="inline-flex items-center gap-2 rounded-2xl bg-curious-blue px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700"
                        >
                            <PlusIcon /> Paket baru
                        </Link>
                    </div>
                </div>

                {tryouts.length === 0 && (
                    <div className="mt-10 rounded-[32px] border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                        Belum ada paket. Buat paket baru atau impor dari file JSON.
                    </div>
                )}

                <div className="mt-10 space-y-4">
                    {tryouts.map((t) => (
                        <div
                            key={t.id}
                            className="flex flex-col gap-5 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div className="flex min-w-0 items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eef8ff] text-curious-blue">
                                    <ClipboardIcon className="h-6 w-6" />
                                </span>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h2 className="text-lg font-semibold text-slate-950">{t.title}</h2>
                                        <StatusBadge published={t.is_published} />
                                    </div>
                                    <InfoBadges
                                        className="mt-3"
                                        items={[
                                            { value: t.sections_count, label: 'mapel', tone: 'blue' },
                                            { value: t.questions_count, label: 'soal', tone: 'blue' },
                                            { label: `Pilih ${t.elective_count} mapel pilihan` },
                                            { value: t.events_count, label: 'event', tone: t.events_count ? 'violet' : 'slate' },
                                            { value: t.finished_count, label: 'kali dikerjakan', tone: t.finished_count ? 'emerald' : 'slate' },
                                        ]}
                                    />
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-wrap gap-3">
                                <Link
                                    href={route('admin.tryouts.edit', t.slug)}
                                    className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                                >
                                    <PencilIcon /> Kelola
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

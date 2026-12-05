import CopyButton from '@/Components/CopyButton';
import EventStatusBadge from '@/Components/EventStatusBadge';
import { ArrowRightIcon, KeyIcon } from '@/Components/Icons';
import QuotaBar from '@/Components/QuotaBar';
import SectionHeading from '@/Components/SectionHeading';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDate, formatScore } from '@/utils/format';
import { Head, Link } from '@inertiajs/react';

export default function Dashboard({ school, events = [] }) {
    return (
        <AuthenticatedLayout>
            <Head title="Dashboard Sekolah" />

            <section className="pb-14 pt-6">
                <SectionHeading
                    eyebrow="Dashboard Sekolah"
                    title={school.name}
                    description={[school.npsn && `NPSN ${school.npsn}`, school.city].filter(Boolean).join(' · ') || 'Bagikan token event kepada siswa. Siswa memasukkan token di menu "Ikuti Tryout".'}
                />

                <div className="mt-6 max-w-3xl rounded-2xl border border-sky-100 bg-[#f8fbff] px-5 py-4 text-sm leading-6 text-slate-600">
                    Cara pakai: bagikan kode token ke siswa → siswa daftar/masuk di aplikasi → buka menu <b>Ikuti Tryout</b> → masukkan token. Setiap akun
                    yang memakai token (siswa maupun pengawas) mengurangi kapasitas token.
                </div>

                {events.length === 0 && (
                    <div className="mt-10 rounded-[32px] border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                        Belum ada event untuk sekolah ini. Hubungi penyelenggara.
                    </div>
                )}

                <div className="mt-10 grid gap-6 xl:grid-cols-2">
                    {events.map((t) => (
                        <div key={t.slug} className="flex flex-col gap-6 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-7">
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-xl font-semibold text-slate-950">{t.name}</h2>
                                    <EventStatusBadge status={t.status} />
                                </div>
                                <p className="mt-2 text-sm text-slate-500">
                                    {formatDate(t.starts_at)} – {formatDate(t.ends_at)}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(135deg,#0f4f82_0%,#2a8ac9_60%,#7fd0f0_100%)] p-5 text-white">
                                <div>
                                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                                        <KeyIcon /> Token
                                    </p>
                                    <p className="mt-1 whitespace-nowrap font-mono text-3xl font-bold tracking-[0.15em]">{t.code}</p>
                                </div>
                                <CopyButton text={t.code} label="Salin token" className="!border-white/30 !bg-white/15 !text-white hover:!bg-white/25" />
                            </div>

                            <QuotaBar used={t.used} quota={t.capacity} />
                            <p className="-mt-4 text-xs text-slate-500">
                                Kapasitas {t.capacity} = {t.quota} siswa + {t.proctor_quota} pengawas
                            </p>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-2xl bg-[#f4f9fd] p-4">
                                    <p className="text-xs text-slate-500">Selesai mengerjakan</p>
                                    <p className="mt-1 text-2xl font-bold text-slate-900">{t.finished}</p>
                                </div>
                                <div className="rounded-2xl bg-[#f4f9fd] p-4">
                                    <p className="text-xs text-slate-500">Rata-rata nilai</p>
                                    <p className="mt-1 text-2xl font-bold text-slate-900">{formatScore(t.average)}</p>
                                </div>
                            </div>

                            <Link
                                href={route('school.events.show', t.slug)}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                            >
                                Hasil & ranking siswa <ArrowRightIcon />
                            </Link>
                        </div>
                    ))}
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

import ConfirmAction from '@/Components/Admin/ConfirmAction';
import PageHeader from '@/Components/Admin/PageHeader';
import CopyButton from '@/Components/CopyButton';
import EventStatusBadge from '@/Components/EventStatusBadge';
import { KeyIcon, TrashIcon, UsersIcon } from '@/Components/Icons';
import QuotaBar from '@/Components/QuotaBar';
import TokenTimer from '@/Components/TokenTimer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { btnSecondary, card } from '@/utils/ui';
import { Head, Link, router } from '@inertiajs/react';
import EventForm from './Partials/EventForm';
import EventResults from './Partials/EventResults';

const btnDanger =
    'inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-40';

export default function Edit({ event, school, tryouts = [], locked, subjects = [], rows = [] }) {
    return (
        <AuthenticatedLayout>
            <Head title={`Kelola ${event.name}`} />

            <section className="pb-14">
                <PageHeader
                    breadcrumbs={[
                        { label: 'Sekolah', href: route('admin.schools.index') },
                        { label: school.name, href: route('admin.schools.edit', school.id) },
                        { label: event.name },
                    ]}
                    back={route('admin.schools.edit', school.id)}
                    backLabel={`Kembali ke ${school.name}`}
                    eyebrow="Kelola event"
                    title={event.name}
                    badge={<EventStatusBadge status={event.status} />}
                    description="Atur jadwal, paket soal, dan kuota token, lalu pantau hasil & ranking peserta event ini."
                    actions={
                        <>
                            <Link href={route('admin.events.cards', event.slug)} className={btnSecondary}>
                                <UsersIcon className="h-4 w-4" /> Kartu peserta
                            </Link>
                            {locked ? (
                                <button type="button" disabled className={btnDanger} title="Event yang tokennya sudah dipakai tidak bisa dihapus. Nonaktifkan saja.">
                                    <TrashIcon /> Hapus event
                                </button>
                            ) : (
                                <ConfirmAction
                                    className={btnDanger}
                                    title="Hapus event ini?"
                                    message={`“${event.name}” beserta token ${event.code} akan dihapus permanen.`}
                                    confirmLabel="Hapus permanen"
                                    onConfirm={() => router.delete(route('admin.events.destroy', event.slug))}
                                >
                                    <TrashIcon /> Hapus event
                                </ConfirmAction>
                            )}
                        </>
                    }
                />

                <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                    <section className={`${card} h-fit p-6`}>
                        <h2 className="mb-5 text-lg font-semibold text-slate-950">Informasi event & kuota</h2>
                        <EventForm key={`${event.slug}-${event.quota}-${event.proctor_quota}`} event={event} tryouts={tryouts} locked={locked} />
                        {locked && <p className="mt-3 text-sm text-slate-500">Paket soal tidak bisa diganti dan event tidak bisa dihapus karena token sudah dipakai.</p>}
                    </section>

                    <section className={`${card} h-fit p-6`}>
                        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
                            <KeyIcon className="h-5 w-5 text-curious-blue" /> Token
                        </h2>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span className="whitespace-nowrap font-mono text-3xl font-bold tracking-[0.12em] text-slate-950">{event.code}</span>
                            <CopyButton text={event.code} label="Salin" className="!text-sm" />
                        </div>
                        <TokenTimer status={event.status} startsAt={event.starts_at} endsAt={event.ends_at} className="mt-3 text-[15px]" />
                        <div className="mt-5">
                            <QuotaBar used={event.used} quota={event.capacity} />
                            <p className="mt-2 text-sm text-slate-500">
                                Kapasitas {event.capacity} = {event.quota} siswa + {event.proctor_quota} pengawas · {event.finished} selesai
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                                {event.participants} nomor peserta diterbitkan · {event.entered} sudah dipakai masuk
                            </p>
                        </div>
                    </section>
                </div>

                <EventResults event={event} subjects={subjects} rows={rows} />
            </section>
        </AuthenticatedLayout>
    );
}

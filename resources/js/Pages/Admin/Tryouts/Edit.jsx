import ConfirmAction from '@/Components/Admin/ConfirmAction';
import LockedNotice from '@/Components/Admin/LockedNotice';
import InfoBadges from '@/Components/Admin/InfoBadges';
import PageHeader from '@/Components/Admin/PageHeader';
import StatusBadge from '@/Components/Admin/StatusBadge';
import { ArrowRightIcon, ChevronIcon, ClockIcon, DownloadIcon, KeyIcon, PlusIcon, TrashIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { btnSecondary } from '@/utils/ui';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import TryoutForm from './Partials/TryoutForm';

const iconButton =
    'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-curious-blue hover:text-curious-blue disabled:pointer-events-none disabled:opacity-30';

function DurationField({ section }) {
    const [value, setValue] = useState(section.duration_minutes);
    const [error, setError] = useState(null);
    const changed = Number(value) !== section.duration_minutes;

    const save = () =>
        router.patch(
            route('admin.sections.update', section.id),
            { duration_minutes: value },
            { preserveScroll: true, onError: (e) => setError(e.duration_minutes), onSuccess: () => setError(null) },
        );

    return (
        <div>
            <div className="flex items-center gap-2">
                <ClockIcon className="h-4 w-4 text-slate-400" />
                <input
                    type="number"
                    min={1}
                    max={600}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && changed && save()}
                    className="w-20 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm focus:border-curious-blue focus:bg-white focus:outline-none focus:ring-0"
                    aria-label={`Durasi ${section.subject} (menit)`}
                />
                <span className="text-sm text-slate-500">menit</span>
                {changed && (
                    <button type="button" onClick={save} className="rounded-xl bg-curious-blue px-3 py-1.5 text-sm font-semibold text-white">
                        Simpan
                    </button>
                )}
            </div>
            <InputError message={error} className="mt-1" />
        </div>
    );
}

function AddSection({ tryout, subjects }) {
    const { data, setData, post, processing, errors, reset } = useForm({ subject_id: '', duration_minutes: 30 });

    const groups = subjects.reduce((acc, s) => {
        const key = s.is_mandatory ? 'Wajib' : (s.group || 'lainnya').toUpperCase();
        (acc[key] ||= []).push(s);
        return acc;
    }, {});

    const submit = (e) => {
        e.preventDefault();
        post(route('admin.sections.store', tryout.slug), { preserveScroll: true, onSuccess: () => reset('subject_id') });
    };

    if (subjects.length === 0) return null;

    return (
        <form onSubmit={submit} className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-4">
            <p className="text-sm font-semibold text-slate-700">Tambah mapel</p>
            <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center">
                <select
                    value={data.subject_id}
                    onChange={(e) => setData('subject_id', e.target.value)}
                    className="select select-bordered w-full rounded-2xl border-slate-200 bg-white md:max-w-xs"
                    required
                >
                    <option value="">Pilih mapel…</option>
                    {Object.entries(groups).map(([group, items]) => (
                        <optgroup key={group} label={group}>
                            {items.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        min={1}
                        max={600}
                        value={data.duration_minutes}
                        onChange={(e) => setData('duration_minutes', e.target.value)}
                        className="w-24 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm focus:border-curious-blue focus:outline-none focus:ring-0"
                        aria-label="Durasi (menit)"
                    />
                    <span className="text-sm text-slate-500">menit</span>
                </div>
                <PrimaryButton disabled={processing} className="gap-2">
                    <PlusIcon /> Tambah
                </PrimaryButton>
            </div>
            <InputError message={errors.subject_id || errors.duration_minutes} className="mt-2" />
        </form>
    );
}

export default function Edit({ tryout, events = [], sections = [], availableSubjects = [], locked, participants }) {
    const move = (id, direction) => router.post(route('admin.sections.move', id), { direction }, { preserveScroll: true });
    const totalQuestions = sections.reduce((n, s) => n + s.questions_count, 0);

    return (
        <AuthenticatedLayout>
            <Head title={`Kelola ${tryout.title}`} />

            <section className="pb-14">
                <PageHeader
                    back={route('admin.tryouts.index')}
                    backLabel="Kembali ke Bank Soal"
                    eyebrow="Kelola paket"
                    title={tryout.title}
                    badge={<StatusBadge published={tryout.is_published} />}
                    description={
                        <InfoBadges
                            items={[
                                { value: sections.length, label: 'mapel', tone: 'blue' },
                                { value: totalQuestions, label: 'soal', tone: 'blue' },
                                { label: `Pilih ${tryout.elective_count} mapel pilihan` },
                                { value: participants, label: 'kali dikerjakan', tone: participants ? 'emerald' : 'slate' },
                            ]}
                        />
                    }
                    actions={
                        <>
                            {events.map((e) => (
                                <Link key={e.slug} href={route('admin.events.edit', e.slug)} className={btnSecondary}>
                                    <KeyIcon /> {e.name}
                                </Link>
                            ))}
                            <a href={route('admin.tryouts.export', tryout.slug)} className={btnSecondary}>
                                <DownloadIcon /> Ekspor JSON
                            </a>
                        </>
                    }
                />

                {locked && <LockedNotice className="mt-8" />}

                <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                        <h2 className="mb-6 text-xl font-semibold text-slate-950">Informasi paket</h2>
                        <TryoutForm key={tryout.slug} tryout={tryout} />
                    </div>

                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                        <h2 className="text-xl font-semibold text-slate-950">Mapel & soal</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Siswa mengerjakan mapel wajib lebih dulu, lalu mapel pilihan sesuai urutan di bawah.
                        </p>

                        <ul className="mt-6 space-y-3">
                            {sections.map((s, i) => (
                                <li key={s.id} className="rounded-2xl border border-slate-200 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="font-semibold text-slate-900">{s.subject}</p>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${
                                                        s.is_mandatory ? 'bg-[#eef8ff] text-curious-blue' : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {s.is_mandatory ? 'Wajib' : 'Pilihan'}
                                                </span>
                                            </div>
                                            <p className={`mt-1 text-sm ${s.questions_count ? 'text-slate-500' : 'font-medium text-rose-600'}`}>
                                                {s.questions_count ? `${s.questions_count} soal` : 'Belum ada soal'}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button type="button" className={iconButton} disabled={i === 0} onClick={() => move(s.id, 'up')} aria-label="Naikkan">
                                                <ChevronIcon direction="up" />
                                            </button>
                                            <button
                                                type="button"
                                                className={iconButton}
                                                disabled={i === sections.length - 1}
                                                onClick={() => move(s.id, 'down')}
                                                aria-label="Turunkan"
                                            >
                                                <ChevronIcon direction="down" />
                                            </button>
                                            {!locked && (
                                                <ConfirmAction
                                                    className={`${iconButton} hover:!border-rose-300 hover:!text-rose-600`}
                                                    title={`Hapus ${s.subject}?`}
                                                    message={`Mapel ini beserta ${s.questions_count} soalnya akan dihapus dari paket.`}
                                                    onConfirm={() => router.delete(route('admin.sections.destroy', s.id), { preserveScroll: true })}
                                                >
                                                    <TrashIcon />
                                                </ConfirmAction>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                        <DurationField key={s.duration_minutes} section={s} />
                                        <Link
                                            href={route('admin.sections.questions.index', s.id)}
                                            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                                        >
                                            Kelola soal <ArrowRightIcon />
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {!locked && <AddSection tryout={tryout} subjects={availableSubjects} />}
                    </div>
                </div>

                {!locked && events.length === 0 && (
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-rose-200 bg-rose-50/60 p-6">
                        <div>
                            <p className="font-semibold text-rose-700">Hapus paket</p>
                            <p className="mt-1 text-sm text-rose-600">Paket dan seluruh soalnya dihapus permanen. Hanya bisa selama belum dipakai event.</p>
                        </div>
                        <ConfirmAction
                            className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-600"
                            title="Hapus paket ini?"
                            message={`"${tryout.title}" beserta ${totalQuestions} soal akan dihapus permanen dan tidak bisa dikembalikan.`}
                            confirmLabel="Hapus permanen"
                            onConfirm={() => router.delete(route('admin.tryouts.destroy', tryout.slug))}
                        >
                            <TrashIcon /> Hapus paket
                        </ConfirmAction>
                    </div>
                )}
            </section>
        </AuthenticatedLayout>
    );
}

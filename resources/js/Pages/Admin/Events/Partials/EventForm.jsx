import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import { fromLocalInput, toLocalInput } from '@/utils/format';
import { Link, useForm } from '@inertiajs/react';

const input =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-[15px] text-slate-900 focus:border-curious-blue focus:bg-white focus:outline-none focus:ring-0 disabled:opacity-60';
const label = 'mb-1.5 block text-sm font-medium text-slate-600';

/** Form event + token. Tanpa `event` = buat event baru untuk `school`. */
export default function EventForm({ event = null, school = null, tryouts = [], locked = false, onSaved }) {
    const { data, setData, setDefaults, transform, post, put, processing, errors, isDirty, reset } = useForm({
        name: event?.name ?? '',
        tryout_id: event?.tryout_id ?? tryouts[0]?.id ?? '',
        starts_at: toLocalInput(event?.starts_at),
        ends_at: toLocalInput(event?.ends_at),
        quota: event?.quota ?? 100,
        proctor_quota: event?.proctor_quota ?? 5,
        description: event?.description ?? '',
        is_active: event?.is_active ?? true,
    });

    transform((d) => ({ ...d, starts_at: fromLocalInput(d.starts_at), ends_at: fromLocalInput(d.ends_at) }));

    const submit = (e) => {
        e.preventDefault();
        event
            ? put(route('admin.events.update', event.slug), { preserveScroll: true, onSuccess: () => setDefaults() })
            : post(route('admin.events.store', school.id), { preserveScroll: true, onSuccess: () => (reset(), onSaved?.()) });
    };

    if (tryouts.length === 0 && !event) {
        return (
            <p className="text-[15px] text-amber-700">
                Belum ada paket soal yang siap dipakai.{' '}
                <Link href={route('admin.tryouts.index')} className="font-semibold underline">
                    Siapkan di Bank Soal
                </Link>
                .
            </p>
        );
    }

    const total = Number(data.quota || 0) + Number(data.proctor_quota || 0);

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
                <div>
                    <label className={label} htmlFor="ev-name">
                        Nama event
                    </label>
                    <input id="ev-name" className={input} value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Tryout TKA Gelombang 1" required />
                    <InputError message={errors.name} className="mt-1 !text-sm" />
                </div>
                <div>
                    <label className={label} htmlFor="ev-tryout">
                        Paket soal
                    </label>
                    <select id="ev-tryout" className={input} value={data.tryout_id} onChange={(e) => setData('tryout_id', e.target.value)} disabled={locked}>
                        {tryouts.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.title}
                            </option>
                        ))}
                    </select>
                    <InputError message={errors.tryout_id} className="mt-1 !text-sm" />
                </div>
                <div>
                    <label className={label} htmlFor="ev-start">
                        Mulai
                    </label>
                    <input id="ev-start" type="datetime-local" className={input} value={data.starts_at} onChange={(e) => setData('starts_at', e.target.value)} required />
                    <InputError message={errors.starts_at} className="mt-1 !text-sm" />
                </div>
                <div>
                    <label className={label} htmlFor="ev-end">
                        Selesai (token tidak bisa dipakai lagi)
                    </label>
                    <input id="ev-end" type="datetime-local" className={input} value={data.ends_at} onChange={(e) => setData('ends_at', e.target.value)} required />
                    <InputError message={errors.ends_at} className="mt-1 !text-sm" />
                </div>
                {/* Kuota mengikuti grid 2 kolom yang sama dengan field lain. */}
                <div>
                    <label className={label} htmlFor="ev-quota">
                        Kuota siswa
                    </label>
                    <input id="ev-quota" type="number" min={1} className={input} value={data.quota} onChange={(e) => setData('quota', e.target.value)} required />
                    <InputError message={errors.quota} className="mt-1 !text-sm" />
                </div>
                <div>
                    <label className={label} htmlFor="ev-proctor">
                        Cadangan pengawas
                    </label>
                    <input id="ev-proctor" type="number" min={0} className={input} value={data.proctor_quota} onChange={(e) => setData('proctor_quota', e.target.value)} required />
                    <InputError message={errors.proctor_quota} className="mt-1 !text-sm" />
                </div>
                <p className="text-sm text-slate-500 md:col-span-2">
                    Kapasitas token: <b className="text-slate-900">{total}</b> akun ({Number(data.quota || 0)} siswa + {Number(data.proctor_quota || 0)} pengawas)
                </p>
            </div>

            <div>
                <label className={label} htmlFor="ev-desc">
                    Deskripsi untuk siswa (opsional)
                </label>
                <textarea id="ev-desc" rows={2} className={input} value={data.description} onChange={(e) => setData('description', e.target.value)} />
            </div>

            <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <Checkbox checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} />
                    Aktif (token bisa dipakai selama jadwal)
                </label>
                <button
                    disabled={processing || (event && !isDirty)}
                    className="ml-auto rounded-xl bg-curious-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-curious-blue-700 disabled:opacity-50"
                >
                    {event ? 'Simpan' : 'Buat event & token'}
                </button>
            </div>
        </form>
    );
}

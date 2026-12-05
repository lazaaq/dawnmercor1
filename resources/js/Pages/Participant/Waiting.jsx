import { ArrowRightIcon, CheckIcon, ClockIcon, KeyIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import TextInput from '@/Components/TextInput';
import TryoutLayout from '@/Layouts/TryoutLayout';
import { formatDate } from '@/utils/format';
import { router, useForm } from '@inertiajs/react';

const groupLabel = { mipa: 'MIPA', ips: 'IPS', bahasa: 'Bahasa' };

const rules = [
    'Mapel dikerjakan berurutan; setiap mapel punya timer sendiri.',
    'Jawaban tersimpan otomatis setiap kali kamu memilih opsi.',
    'Sesi yang waktunya habis akan ditutup dan dinilai otomatis.',
    'Soal PG kompleks: pilih semua jawaban yang benar untuk mendapat nilai.',
    'Kalau perangkat mati, masuk lagi dengan nomor peserta yang sama untuk melanjutkan.',
];

/** Halaman 2 siswa: ruang tunggu. Pilih mapel pilihan sambil menunggu, lalu masukkan token dari pengawas. */
export default function Waiting({ participant, event, mandatory = [], electives = [] }) {
    const { data, setData, post, processing, errors } = useForm({ code: '', electives: [] });
    const need = Math.min(event.elective_count, electives.length);
    const isOpen = event.status === 'open';

    const toggle = (id) => {
        if (data.electives.includes(id)) return setData('electives', data.electives.filter((x) => x !== id));
        if (data.electives.length >= need) return;
        setData('electives', [...data.electives, id]);
    };

    const chosen = electives.filter((e) => data.electives.includes(e.subject_id));
    const totalMinutes = [...mandatory, ...chosen].reduce((sum, s) => sum + s.duration_minutes, 0);
    const totalQuestions = [...mandatory, ...chosen].reduce((sum, s) => sum + s.questions_count, 0);
    const ready = data.electives.length === need && data.code.trim() !== '';

    const submit = (e) => {
        e.preventDefault();
        post(route('participant.start'));
    };

    return (
        <TryoutLayout
            title="Ruang Tunggu"
            headerLeft={<p className="truncate text-sm font-bold text-slate-900">{event.name}</p>}
            headerRight={
                <button
                    type="button"
                    onClick={() => router.post(route('participant.leave'))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    Bukan saya? Keluar
                </button>
            }
        >
            <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-6 xl:grid-cols-[1fr_380px]">
                <div className="space-y-6">
                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">Ruang tunggu</p>
                        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">Halo, {participant.name}</h1>
                        <p className="mt-3 text-base leading-8 text-slate-600">
                            Tunggu sampai pengawas membacakan token. {need > 0 ? `Sambil menunggu, pilih ${need} mapel pilihan di bawah.` : ''}
                        </p>
                        <div className="mt-5 flex flex-wrap gap-2 text-sm">
                            <span className="rounded-xl bg-[#eef8ff] px-3 py-1.5 font-mono font-semibold tracking-wider text-curious-blue">{participant.number}</span>
                            <span className="rounded-xl bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">{event.school}</span>
                            <span className="rounded-xl border border-slate-200 px-3 py-1.5 text-slate-600">Ditutup {formatDate(event.ends_at)}</span>
                        </div>
                        {event.description && <p className="mt-5 text-[15px] leading-7 text-slate-600">{event.description}</p>}

                        <h3 className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-slate-500">Mapel wajib</h3>
                        <div className="mt-4 grid gap-3 md:grid-cols-3">
                            {mandatory.map((s) => (
                                <div key={s.subject_id} className="rounded-2xl border border-curious-blue/30 bg-[#eef8ff] p-4">
                                    <p className="font-semibold text-slate-900">{s.name}</p>
                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                        <ClockIcon className="h-3.5 w-3.5" /> {s.duration_minutes} menit · {s.questions_count} soal
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {need > 0 && (
                        <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-xl font-semibold text-slate-950">Pilih {need} mapel pilihan</h3>
                                    <p className="mt-1 text-sm text-slate-500">Sesuaikan dengan minat atau rencana jurusan kuliah.</p>
                                </div>
                                <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">
                                    {data.electives.length}/{need} dipilih
                                </span>
                            </div>
                            <InputError message={errors.electives} className="mt-3" />

                            <div className="mt-6 grid gap-4 md:grid-cols-2">
                                {electives.map((s) => {
                                    const selected = data.electives.includes(s.subject_id);
                                    const disabled = !selected && data.electives.length >= need;
                                    return (
                                        <button
                                            type="button"
                                            key={s.subject_id}
                                            onClick={() => toggle(s.subject_id)}
                                            disabled={disabled}
                                            className={`flex items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                                                selected
                                                    ? 'border-curious-blue bg-curious-blue text-white shadow-md shadow-curious-blue/20'
                                                    : 'border-slate-200 bg-white hover:border-curious-blue/40 hover:bg-[#f8fbff] disabled:cursor-not-allowed disabled:opacity-50'
                                            }`}
                                        >
                                            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${selected ? 'border-white/40 bg-white/20' : 'border-slate-300'}`}>
                                                {selected && <CheckIcon />}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2">
                                                    <span className="font-semibold">{s.name}</span>
                                                    {s.group && (
                                                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${selected ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                                                            {groupLabel[s.group] ?? s.group}
                                                        </span>
                                                    )}
                                                </span>
                                                <span className={`mt-1 block text-xs ${selected ? 'text-white/80' : 'text-slate-500'}`}>
                                                    {s.duration_minutes} menit · {s.questions_count} soal
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                <aside className="h-fit space-y-6 xl:sticky xl:top-24">
                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
                        <label htmlFor="code" className="flex items-center gap-2 text-base font-semibold text-slate-900">
                            <KeyIcon className="h-5 w-5 text-curious-blue" /> Token ujian
                        </label>
                        <p className="mt-1 text-sm text-slate-500">Diberikan pengawas saat semua peserta sudah siap.</p>
                        <TextInput
                            id="code"
                            value={data.code}
                            onChange={(e) => setData('code', e.target.value.toUpperCase())}
                            placeholder="XXXX-XXXX"
                            autoComplete="off"
                            autoCapitalize="characters"
                            className="mt-4 text-center font-mono text-lg uppercase tracking-[0.2em]"
                        />
                        <InputError message={errors.code} className="mt-2" />

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-[#f4f9fd] p-4">
                                <p className="text-xs text-slate-500">Total soal</p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">{totalQuestions}</p>
                            </div>
                            <div className="rounded-2xl bg-[#f4f9fd] p-4">
                                <p className="text-xs text-slate-500">Total waktu</p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">{totalMinutes}&prime;</p>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing || !ready || !isOpen}
                            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-curious-blue text-sm font-bold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {!isOpen ? (event.status === 'upcoming' ? `Dibuka ${formatDate(event.starts_at)}` : 'Event tidak sedang berlangsung') : processing ? 'Menyiapkan...' : 'Mulai Ujian'}
                            {isOpen && !processing && <ArrowRightIcon />}
                        </button>
                        {isOpen && data.electives.length !== need && <p className="mt-2 text-center text-xs text-slate-500">Pilih {need} mapel pilihan dulu.</p>}

                        <ul className="mt-6 space-y-3 text-sm text-slate-600">
                            {rules.map((r) => (
                                <li key={r} className="flex gap-3">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-curious-blue" />
                                    {r}
                                </li>
                            ))}
                        </ul>
                    </div>
                </aside>
            </form>
        </TryoutLayout>
    );
}

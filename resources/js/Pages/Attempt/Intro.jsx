import { ArrowRightIcon, CheckIcon, ClockIcon } from '@/Components/Icons';
import TryoutLayout from '@/Layouts/TryoutLayout';
import { router, useForm } from '@inertiajs/react';

export default function Intro({ attempt, section, sections }) {
    const { post, processing } = useForm({});

    const begin = () => post(route('attempts.begin', [attempt.id, section.id]));

    return (
        <TryoutLayout
            title={`Sesi ${section.name}`}
            headerLeft={<p className="truncate text-sm font-bold text-slate-900">{attempt.tryout_title}</p>}
            headerRight={
                <button
                    type="button"
                    onClick={() => router.post(route('participant.leave'))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    Simpan & keluar
                </button>
            }
        >
            <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
                <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-10">
                    <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">
                        Sesi {section.index} dari {section.total}
                    </p>
                    <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">{section.name}</h1>
                    {section.description && <p className="mt-4 text-base leading-8 text-slate-600">{section.description}</p>}

                    <div className="mt-8 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl bg-[#f4f9fd] p-5">
                            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Jumlah soal</p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">{section.questions_count}</p>
                        </div>
                        <div className="rounded-2xl bg-[#f4f9fd] p-5">
                            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">Durasi</p>
                            <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-slate-900">
                                <ClockIcon className="h-6 w-6 text-curious-blue" /> {section.duration_minutes} menit
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-800">
                        Timer dimulai saat kamu menekan <strong>Mulai Sesi</strong> dan tetap berjalan walau halaman ditutup. Pastikan koneksi stabil.
                    </div>

                    <button
                        type="button"
                        onClick={begin}
                        disabled={processing}
                        className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-curious-blue px-8 text-sm font-bold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700 disabled:opacity-60"
                    >
                        {processing ? 'Menyiapkan soal...' : 'Mulai Sesi'} <ArrowRightIcon />
                    </button>
                </div>

                <div className="h-fit rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-curious-blue">Urutan Sesi</p>
                    <ol className="mt-5 space-y-3">
                        {sections.map((s, i) => (
                            <li
                                key={s.id}
                                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                                    s.status === 'current' ? 'border-curious-blue bg-[#eef8ff]' : s.status === 'done' ? 'border-emerald-100 bg-emerald-50' : 'border-slate-100'
                                }`}
                            >
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                                        s.status === 'done' ? 'bg-emerald-500 text-white' : s.status === 'current' ? 'bg-curious-blue text-white' : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {s.status === 'done' ? <CheckIcon /> : i + 1}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-slate-800">{s.name}</span>
                                    <span className="text-xs text-slate-500">{s.duration_minutes} menit</span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </TryoutLayout>
    );
}

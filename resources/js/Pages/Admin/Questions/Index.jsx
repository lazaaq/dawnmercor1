import ConfirmAction from '@/Components/Admin/ConfirmAction';
import { CheckIcon, ChevronIcon, LockIcon, PencilIcon, PlusIcon, TrashIcon } from '@/Components/Icons';
import PageHeader from '@/Components/Admin/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { btnPrimary } from '@/utils/ui';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const LETTERS = 'ABCDEFGH';
const PREF_KEY = 'admin.questions.view';

const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:pointer-events-none disabled:opacity-25';

// Konten HTML soal tanpa margin bawaan agar rapat.
const html = 'soal-content [&_p:last-child]:mb-0 [&_p]:mb-1';

function readPrefs() {
    try {
        return { explanations: false, stimulus: false, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') };
    } catch {
        return { explanations: false, stimulus: false };
    }
}

/** Kelompokkan soal berurutan yang memakai stimulus yang sama, agar stimulus cukup tampil sekali. */
function groupByStimulus(questions) {
    const groups = [];
    questions.forEach((q, index) => {
        const last = groups[groups.length - 1];
        if (q.stimulus && last && last.stimulus === q.stimulus) {
            last.items.push({ q, index });
        } else {
            groups.push({ stimulus: q.stimulus, items: [{ q, index }] });
        }
    });
    return groups;
}

function Toggle({ checked, onChange, children }) {
    return (
        <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-medium text-slate-600">
            <input type="checkbox" className="toggle toggle-primary toggle-sm" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            {children}
        </label>
    );
}

function Stimulus({ html: content, range, expandedByDefault }) {
    const [open, setOpen] = useState(expandedByDefault);
    useEffect(() => setOpen(expandedByDefault), [expandedByDefault]);

    return (
        <div className="border-b border-slate-100 bg-[#f8fbff] px-4 py-3">
            <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-1.5 text-left text-xs font-semibold uppercase tracking-wider text-sky-700">
                <ChevronIcon direction={open ? 'down' : 'right'} className="h-3.5 w-3.5" />
                Stimulus · soal {range}
            </button>
            <div className={`relative mt-1.5 text-base leading-7 text-slate-700 ${open ? '' : 'max-h-14 overflow-hidden'}`}>
                <div className={html} dangerouslySetInnerHTML={{ __html: content }} />
                {!open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#f8fbff]" />}
            </div>
        </div>
    );
}

function QuestionRow({ q, index, total, locked, showExplanation }) {
    const [openExplanation, setOpenExplanation] = useState(false);
    const explanationVisible = showExplanation || openExplanation;
    const correct = q.options.filter((o) => o.is_correct).length;
    const move = (direction) => router.post(route('admin.questions.move', q.id), { direction }, { preserveScroll: true });

    return (
        <div id={`soal-${index + 1}`} className="group flex scroll-mt-32 gap-3 px-4 py-4">
            <div className="w-8 shrink-0 pt-0.5 text-right text-lg font-bold text-curious-blue">{index + 1}</div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                    <div className={`min-w-0 flex-1 text-[17px] leading-8 text-slate-900 ${html}`} dangerouslySetInnerHTML={{ __html: q.body }} />
                    {q.type === 'complex' && (
                        <span className="mt-0.5 shrink-0 rounded bg-violet-50 px-1.5 py-0.5 text-xs font-bold uppercase text-violet-700">PGK · {correct} kunci</span>
                    )}
                </div>

                <ol className="mt-2 grid gap-x-4 gap-y-1 xl:grid-cols-2">
                    {q.options.map((o, i) => (
                        <li
                            key={o.id}
                            className={`flex items-start gap-2 rounded-lg px-2 py-1 text-base leading-7 ${o.is_correct ? 'bg-emerald-50 text-emerald-900' : 'text-slate-600'}`}
                        >
                            <span
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                                    o.is_correct ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                                }`}
                            >
                                {o.is_correct ? <CheckIcon className="h-3.5 w-3.5" /> : LETTERS[i]}
                            </span>
                            <span className={`min-w-0 ${html}`} dangerouslySetInnerHTML={{ __html: o.body }} />
                        </li>
                    ))}
                </ol>

                {q.explanation ? (
                    explanationVisible ? (
                        <div className="mt-2 rounded-lg border-l-2 border-emerald-300 bg-slate-50 px-3 py-2 text-[15px] leading-7 text-slate-600">
                            {!showExplanation && (
                                <button type="button" onClick={() => setOpenExplanation(false)} className="float-right text-sm font-semibold text-slate-400 hover:text-slate-600">
                                    Tutup
                                </button>
                            )}
                            <span className="font-semibold text-emerald-700">Pembahasan: </span>
                            <span className={`${html} [&_p]:inline`} dangerouslySetInnerHTML={{ __html: q.explanation }} />
                        </div>
                    ) : (
                        <button type="button" onClick={() => setOpenExplanation(true)} className="mt-2 text-sm font-semibold text-slate-400 hover:text-curious-blue">
                            Lihat pembahasan
                        </button>
                    )
                ) : (
                    <p className="mt-2 text-sm font-semibold text-amber-600">Belum ada pembahasan</p>
                )}
            </div>

            <div className="flex shrink-0 flex-col items-center opacity-60 transition group-hover:opacity-100 sm:flex-row sm:items-start">
                <button type="button" className={iconBtn} disabled={index === 0} onClick={() => move('up')} title="Naikkan">
                    <ChevronIcon direction="up" />
                </button>
                <button type="button" className={iconBtn} disabled={index === total - 1} onClick={() => move('down')} title="Turunkan">
                    <ChevronIcon direction="down" />
                </button>
                <Link href={route('admin.questions.edit', q.id)} className={iconBtn} title="Ubah">
                    <PencilIcon />
                </Link>
                {!locked && (
                    <ConfirmAction
                        className={`${iconBtn} hover:!bg-rose-50 hover:!text-rose-600`}
                        title={`Hapus soal nomor ${index + 1}?`}
                        message="Soal dan opsi jawabannya akan dihapus permanen."
                        onConfirm={() => router.delete(route('admin.questions.destroy', q.id), { preserveScroll: true })}
                    >
                        <TrashIcon />
                    </ConfirmAction>
                )}
            </div>
        </div>
    );
}

export default function Index({ section, questions = [] }) {
    const [prefs, setPrefs] = useState(readPrefs);
    const groups = useMemo(() => groupByStimulus(questions), [questions]);
    const complex = questions.filter((q) => q.type === 'complex').length;
    const missing = questions.filter((q) => !q.explanation).length;

    const updatePrefs = (patch) => {
        const next = { ...prefs, ...patch };
        setPrefs(next);
        try {
            localStorage.setItem(PREF_KEY, JSON.stringify(next));
        } catch {
            // Penyimpanan browser tidak tersedia: preferensi hanya berlaku di halaman ini.
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Soal ${section.subject}`} />

            <section className="pb-14">
                <PageHeader
                    wide
                    breadcrumbs={[
                        { label: 'Bank Soal', href: route('admin.tryouts.index') },
                        { label: section.tryout.title, href: route('admin.tryouts.edit', section.tryout.slug) },
                        { label: section.subject },
                    ]}
                    eyebrow="Daftar soal"
                    title={section.subject}
                    description={
                        <>
                            {questions.length} soal · {questions.length - complex} PG · {complex} PG kompleks · {section.duration_minutes} menit
                            {missing > 0 && <span className="text-amber-600"> · {missing} tanpa pembahasan</span>}
                        </>
                    }
                    actions={
                        !section.locked && (
                            <Link href={route('admin.sections.questions.create', section.id)} className={btnPrimary}>
                                <PlusIcon /> Tambah soal
                            </Link>
                        )
                    }
                />

                {/* Bilah navigasi soal: menempel di atas saat menggulir. */}
                <div className="z-10 mt-6 border-y border-slate-200 bg-[#f4f9fd]/95 py-3 backdrop-blur lg:sticky lg:top-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        {questions.length > 0 ? (
                            <nav className="flex flex-wrap gap-1.5" aria-label="Lompat ke nomor soal">
                                {questions.map((q, i) => (
                                    <a
                                        key={q.id}
                                        href={`#soal-${i + 1}`}
                                        title={!q.explanation ? 'Belum ada pembahasan' : q.type === 'complex' ? 'PG kompleks' : 'Pilihan ganda'}
                                        className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-sm font-semibold transition hover:ring-1 hover:ring-curious-blue ${
                                            !q.explanation ? 'bg-amber-100 text-amber-800' : q.type === 'complex' ? 'bg-violet-100 text-violet-800' : 'bg-white text-slate-600'
                                        }`}
                                    >
                                        {i + 1}
                                    </a>
                                ))}
                            </nav>
                        ) : (
                            <span />
                        )}
                        <div className="flex flex-wrap items-center gap-4">
                            <Toggle checked={prefs.stimulus} onChange={(v) => updatePrefs({ stimulus: v })}>
                                Buka stimulus
                            </Toggle>
                            <Toggle checked={prefs.explanations} onChange={(v) => updatePrefs({ explanations: v })}>
                                Pembahasan
                            </Toggle>
                        </div>
                    </div>
                </div>

                {section.locked && (
                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                        <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Paket sudah dikerjakan peserta: soal tidak bisa ditambah atau dihapus. Isi teks, kunci, dan pembahasan masih bisa diubah.
                    </p>
                )}

                {questions.length === 0 && (
                    <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-[15px] text-slate-500">Belum ada soal di mapel ini.</div>
                )}

                <div className="mt-4 space-y-3">
                    {groups.map((g) => {
                        const first = g.items[0].index + 1;
                        const last = g.items[g.items.length - 1].index + 1;

                        return (
                            <section key={g.items[0].q.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                                {g.stimulus && <Stimulus html={g.stimulus} range={first === last ? first : `${first}–${last}`} expandedByDefault={prefs.stimulus} />}
                                <div className="divide-y divide-slate-100">
                                    {g.items.map(({ q, index }) => (
                                        <QuestionRow
                                            key={q.id}
                                            q={q}
                                            index={index}
                                            total={questions.length}
                                            locked={section.locked}
                                            showExplanation={prefs.explanations}
                                        />
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

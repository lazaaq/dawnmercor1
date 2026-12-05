import LockedNotice from '@/Components/Admin/LockedNotice';
import PageHeader from '@/Components/Admin/PageHeader';
import { CheckIcon, ChevronIcon, PlusIcon, TrashIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TextArea from '@/Components/TextArea';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { lazy, Suspense, useState } from 'react';

// CKEditor cukup besar: dimuat hanya saat form soal dibuka.
const RichTextEditor = lazy(() => import('@/Components/Admin/RichTextEditor'));

const LETTERS = 'ABCDEFGH';
const blankOption = () => ({ id: null, body: '', is_correct: false });

function Preview({ data }) {
    return (
        <div className="space-y-4">
            {data.stimulus && (
                <div className="soal-content rounded-2xl border border-slate-100 bg-[#f8fbff] p-5 text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: data.stimulus }} />
            )}
            <div className="soal-content rounded-2xl border border-slate-100 bg-[#fafcff] p-5 text-base font-medium leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: data.body || '<em>Pertanyaan kosong</em>' }} />
            {data.type === 'complex' && <p className="text-sm font-semibold text-violet-700">Pilih semua jawaban yang benar.</p>}
            <ul className="space-y-2">
                {data.options.map((o, i) => (
                    <li
                        key={i}
                        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${o.is_correct ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                    >
                        <span className="font-semibold text-slate-500">{LETTERS[i]}.</span>
                        <span className="soal-content flex-1" dangerouslySetInnerHTML={{ __html: o.body || '<em>Opsi kosong</em>' }} />
                        {o.is_correct && <CheckIcon className="mt-0.5 h-4 w-4 text-emerald-600" />}
                    </li>
                ))}
            </ul>
            {data.explanation && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Pembahasan</p>
                    <div className="soal-content mt-3 text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: data.explanation }} />
                </div>
            )}
        </div>
    );
}

let uid = 0;
const withKey = (o) => ({ ...o, _key: o.id ? `id-${o.id}` : `new-${++uid}` });
const hasHtml = (text) => /<[a-z][\s\S]*>/i.test(text ?? '');

function EditorField({ id, value, onChange, placeholder, height = 188, compact = false, editorKey }) {
    return (
        <Suspense fallback={<div style={{ height }} className="animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />}>
            <RichTextEditor key={editorKey} id={id} value={value} onChange={onChange} placeholder={placeholder} compact={compact} />
        </Suspense>
    );
}

// Komponen dibuat ulang per soal (lihat ekspor di bawah) agar state form tidak terbawa saat pindah soal.
export default function Form(props) {
    return <QuestionForm key={props.question?.id ?? 'new'} {...props} />;
}

function QuestionForm({ section, question, nav = null }) {
    const editing = Boolean(question);
    const locked = section.locked;
    const [tab, setTab] = useState('edit');
    const [editorKey, setEditorKey] = useState(0);
    // Opsi memakai editor teks kaya jika ada opsi yang sudah berisi HTML; admin bisa mengubahnya.
    const [richOptions, setRichOptions] = useState(() => (question?.options ?? []).some((o) => hasHtml(o.body)));

    const { data, setData, setDefaults, post, put, processing, errors, transform, reset, isDirty } = useForm({
        type: question?.type ?? 'single',
        stimulus: question?.stimulus ?? '',
        body: question?.body ?? '',
        explanation: question?.explanation ?? '',
        options: (question?.options ?? [blankOption(), blankOption(), blankOption(), blankOption(), blankOption()]).map(withKey),
        add_another: false,
    });

    const updateOption = (index, patch) => setData('options', data.options.map((o, i) => (i === index ? { ...o, ...patch } : o)));

    const toggleCorrect = (index) =>
        setData(
            'options',
            data.options.map((o, i) => {
                if (data.type === 'single') return { ...o, is_correct: i === index };
                return i === index ? { ...o, is_correct: !o.is_correct } : o;
            }),
        );

    const changeType = (type) => {
        // Saat pindah ke PG biasa, sisakan satu kunci saja.
        const firstCorrect = data.options.findIndex((o) => o.is_correct);
        setData((d) => ({
            ...d,
            type,
            options: type === 'single' ? d.options.map((o, i) => ({ ...o, is_correct: i === firstCorrect })) : d.options,
        }));
    };

    const submit = (addAnother = false) => {
        transform((d) => ({ ...d, add_another: addAnother }));
        editing
            ? put(route('admin.questions.update', question.id), { preserveScroll: true, onSuccess: () => setDefaults() })
            : post(route('admin.sections.questions.store', section.id), {
                  // Halaman yang sama dimuat ulang: kosongkan form untuk soal berikutnya.
                  onSuccess: () => addAnother && (reset(), setEditorKey((k) => k + 1), setTab('edit'), window.scrollTo({ top: 0 })),
              });
    };

    // Pindah soal: ingatkan jika ada perubahan yang belum disimpan.
    const guardLeave = (e) => {
        if (isDirty && !window.confirm('Perubahan soal ini belum disimpan. Tetap pindah soal?')) e.preventDefault();
    };

    const optionError = Object.entries(errors).find(([k]) => k.startsWith('options'))?.[1];
    const listUrl = route('admin.sections.questions.index', section.id);
    const navBtn =
        'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-curious-blue hover:text-curious-blue';

    return (
        <AuthenticatedLayout>
            <Head title={editing ? `Soal ${nav?.number ?? ''} · ${section.subject}` : 'Soal Baru'} />

            <section className="pb-14">
                <PageHeader
                    back={listUrl}
                    backLabel={`Kembali ke daftar soal ${section.subject}`}
                    eyebrow={`${section.tryout.title} · ${section.subject}`}
                    title={editing ? `Ubah soal nomor ${nav?.number ?? ''}` : 'Tambah soal baru'}
                />

                {editing && locked && <LockedNotice className="mt-8" />}

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        submit(false);
                    }}
                    className="mt-8 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8"
                >
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex gap-2 rounded-2xl bg-slate-100 p-1">
                            {[
                                ['edit', 'Tulis'],
                                ['preview', 'Pratinjau'],
                            ].map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setTab(key)}
                                    className={`rounded-xl px-5 py-2 text-sm font-semibold transition ${tab === key ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {editing && nav && (
                            <div className="ml-auto flex items-center gap-2">
                                <span className="mr-1 text-sm font-medium text-slate-500">
                                    Soal {nav.number} dari {nav.total}
                                </span>
                                {nav.prev ? (
                                    <Link href={route('admin.questions.edit', nav.prev)} onClick={guardLeave} className={navBtn} title="Soal sebelumnya" aria-label="Soal sebelumnya">
                                        <ChevronIcon direction="left" className="h-5 w-5" />
                                    </Link>
                                ) : (
                                    <span className={`${navBtn} pointer-events-none opacity-30`}>
                                        <ChevronIcon direction="left" className="h-5 w-5" />
                                    </span>
                                )}
                                {nav.next ? (
                                    <Link href={route('admin.questions.edit', nav.next)} onClick={guardLeave} className={navBtn} title="Soal berikutnya" aria-label="Soal berikutnya">
                                        <ChevronIcon direction="right" className="h-5 w-5" />
                                    </Link>
                                ) : (
                                    <span className={`${navBtn} pointer-events-none opacity-30`}>
                                        <ChevronIcon direction="right" className="h-5 w-5" />
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {tab === 'preview' ? (
                        <Preview data={data} />
                    ) : (
                        <div className="space-y-6">
                            <div>
                                <InputLabel value="Tipe soal" />
                                <div className="flex flex-wrap gap-3">
                                    {[
                                        ['single', 'Pilihan ganda', 'Tepat 1 jawaban benar'],
                                        ['complex', 'PG kompleks', 'Bisa lebih dari 1 jawaban benar; dinilai benar jika semua tepat'],
                                    ].map(([value, label, hint]) => (
                                        <label
                                            key={value}
                                            className={`flex flex-1 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 md:max-w-xs ${
                                                data.type === value ? 'border-curious-blue bg-[#eef8ff]' : 'border-slate-200'
                                            }`}
                                        >
                                            <input type="radio" name="type" className="radio radio-sm radio-primary mt-0.5" checked={data.type === value} onChange={() => changeType(value)} />
                                            <span>
                                                <span className="block text-sm font-semibold text-slate-900">{label}</span>
                                                <span className="block text-sm leading-5 text-slate-500">{hint}</span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <InputError message={errors.type} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="stimulus" value="Stimulus / bacaan (opsional)" />
                                <EditorField
                                    editorKey={`stimulus-${editorKey}`}
                                    id="stimulus"
                                    value={data.stimulus}
                                    onChange={(html) => setData('stimulus', html)}
                                    placeholder="Teks bacaan, tabel, atau gambar yang dipakai soal"
                                />
                                <InputError message={errors.stimulus} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="body" value="Pertanyaan" />
                                <EditorField editorKey={`body-${editorKey}`} id="body" value={data.body} onChange={(html) => setData('body', html)} placeholder="Tulis pertanyaan" />
                                <InputError message={errors.body} className="mt-2" />
                            </div>

                            <div>
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <InputLabel
                                        className="!mb-0"
                                        value={data.type === 'single' ? 'Opsi jawaban (klik huruf untuk menandai kunci)' : 'Opsi jawaban (centang semua kunci)'}
                                    />
                                    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-medium text-slate-600">
                                        <input type="checkbox" className="toggle toggle-primary toggle-sm" checked={richOptions} onChange={(e) => setRichOptions(e.target.checked)} />
                                        Editor teks kaya untuk opsi
                                    </label>
                                </div>
                                {!richOptions && data.options.some((o) => hasHtml(o.body)) && (
                                    <p className="mb-2 text-sm text-amber-700">Beberapa opsi berisi format (HTML). Aktifkan editor teks kaya agar format tidak tampil sebagai kode.</p>
                                )}
                                <div className="space-y-3">
                                    {data.options.map((o, i) => (
                                        <div key={o._key} className="flex items-start gap-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleCorrect(i)}
                                                className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-sm font-semibold transition ${
                                                    o.is_correct ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-400'
                                                }`}
                                                aria-pressed={o.is_correct}
                                                aria-label={`Tandai opsi ${LETTERS[i]} sebagai kunci`}
                                            >
                                                {o.is_correct ? <CheckIcon /> : LETTERS[i]}
                                            </button>
                                            <div className="min-w-0 flex-1">
                                                {richOptions ? (
                                                    <EditorField
                                                        editorKey={`${o._key}-${editorKey}`}
                                                        value={o.body}
                                                        onChange={(html) => updateOption(i, { body: html })}
                                                        placeholder={`Opsi ${LETTERS[i]}`}
                                                        height={96}
                                                        compact
                                                    />
                                                ) : (
                                                    <TextArea
                                                        rows={Math.min(4, Math.max(1, Math.ceil((o.body?.length ?? 0) / 80)))}
                                                        value={o.body}
                                                        onChange={(e) => updateOption(i, { body: e.target.value })}
                                                        placeholder={`Opsi ${LETTERS[i]}`}
                                                        required
                                                    />
                                                )}
                                            </div>
                                            {!locked && data.options.length > 2 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setData('options', data.options.filter((_, j) => j !== i))}
                                                    className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-300 hover:text-rose-600"
                                                    aria-label={`Hapus opsi ${LETTERS[i]}`}
                                                >
                                                    <TrashIcon />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                {!locked && data.options.length < 8 && (
                                    <button
                                        type="button"
                                        onClick={() => setData('options', [...data.options, withKey(blankOption())])}
                                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-curious-blue"
                                    >
                                        <PlusIcon /> Tambah opsi
                                    </button>
                                )}
                                <InputError message={optionError} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="explanation" value="Pembahasan (tampil setelah siswa selesai)" />
                                <EditorField
                                    editorKey={`explanation-${editorKey}`}
                                    id="explanation"
                                    value={data.explanation}
                                    onChange={(html) => setData('explanation', html)}
                                    placeholder="Jelaskan jawaban yang benar"
                                />
                                <InputError message={errors.explanation} className="mt-2" />
                            </div>
                        </div>
                    )}

                    <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
                        <PrimaryButton disabled={processing}>{editing ? 'Simpan perubahan' : 'Simpan soal'}</PrimaryButton>
                        {!editing && (
                            <SecondaryButton disabled={processing} onClick={() => submit(true)}>
                                Simpan & tambah lagi
                            </SecondaryButton>
                        )}
                        {editing && isDirty && <span className="text-sm text-amber-600">Ada perubahan belum disimpan</span>}
                        <Link href={listUrl} onClick={guardLeave} className="px-3 text-sm font-semibold text-slate-500 hover:text-slate-800">
                            {editing ? 'Kembali ke daftar' : 'Batal'}
                        </Link>
                    </div>
                </form>
            </section>
        </AuthenticatedLayout>
    );
}

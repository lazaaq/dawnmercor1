import Breadcrumbs from '@/Components/Breadcrumbs';
import Checkbox from '@/Components/Checkbox';
import { UploadIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SectionHeading from '@/Components/SectionHeading';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';

const example = `{
  "tryout": {
    "slug": "tka-sma-paket-2",
    "title": "Tryout TKA SMA Paket 2",
    "elective_count": 2,
    "is_published": false
  },
  "sections": [
    {
      "subject": "matematika",
      "duration_minutes": 75,
      "questions": [
        {
          "type": "single",
          "stimulus": null,
          "body": "<p>2 + 2 = ...</p>",
          "explanation": "<p>2 + 2 = 4</p>",
          "options": [
            { "body": "3" },
            { "body": "4", "correct": true }
          ]
        }
      ]
    }
  ]
}`;

export default function Import({ subjects = [] }) {
    const { data, setData, post, processing, errors, progress } = useForm({ file: null, replace: false });

    const submit = (e) => {
        e.preventDefault();
        if (data.replace && !window.confirm('Semua hasil peserta untuk paket dengan slug yang sama akan dihapus permanen. Lanjutkan?')) return;
        post(route('admin.import.store'), { forceFormData: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Impor JSON" />

            <section className="pb-14 pt-6">
                <Breadcrumbs className="mb-8" items={[{ label: 'Bank Soal', href: route('admin.tryouts.index') }, { label: 'Impor JSON' }]} />
                <SectionHeading
                    eyebrow="Impor Bank Soal"
                    title="Unggah paket tryout dari file JSON."
                    description="Slug baru membuat paket baru. Slug yang sudah ada akan diganti seluruh isinya."
                />

                <div className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <form onSubmit={submit} className="h-fit space-y-5 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[24px] border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center transition hover:border-curious-blue">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef8ff] text-curious-blue">
                                <UploadIcon className="h-6 w-6" />
                            </span>
                            <span className="text-sm font-semibold text-slate-800">{data.file ? data.file.name : 'Pilih file .json'}</span>
                            <span className="text-sm text-slate-500">Maksimal 5 MB</span>
                            <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => setData('file', e.target.files[0] ?? null)} />
                        </label>
                        <InputError message={errors.file} />

                        <label className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 px-4 py-3">
                            <Checkbox className="mt-0.5" checked={data.replace} onChange={(e) => setData('replace', e.target.checked)} />
                            <span className="text-sm leading-6 text-rose-700">
                                Timpa paket yang sudah punya peserta. <b>Hasil peserta paket itu ikut terhapus permanen.</b>
                            </span>
                        </label>

                        {progress && <progress className="progress progress-primary w-full" value={progress.percentage} max="100" />}

                        <PrimaryButton disabled={processing || !data.file} className="gap-2">
                            <UploadIcon /> Impor
                        </PrimaryButton>
                    </form>

                    <div className="space-y-6">
                        <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                            <h2 className="text-lg font-semibold text-slate-950">Format file</h2>
                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                <code>type</code>: <code>single</code> (tepat 1 kunci) atau <code>complex</code> (minimal 1 kunci). Isian boleh HTML.
                            </p>
                            <pre className="mt-4 max-h-80 overflow-auto rounded-2xl bg-slate-950 p-4 text-sm leading-5 text-slate-100">{example}</pre>
                        </div>
                        <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                            <h2 className="text-lg font-semibold text-slate-950">Kode mapel</h2>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {subjects.map((s) => (
                                    <span
                                        key={s.code}
                                        className={`rounded-xl px-3 py-1.5 text-sm ${s.is_mandatory ? 'bg-[#eef8ff] text-curious-blue' : 'border border-slate-200 text-slate-600'}`}
                                    >
                                        <b>{s.code}</b> · {s.name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

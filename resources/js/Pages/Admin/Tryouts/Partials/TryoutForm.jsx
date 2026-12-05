import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextArea from '@/Components/TextArea';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';

export default function TryoutForm({ tryout = null, submitLabel = 'Simpan', showPublish = true }) {
    const { data, setData, setDefaults, post, patch, processing, errors, isDirty } = useForm({
        title: tryout?.title ?? '',
        slug: tryout?.slug ?? '',
        description: tryout?.description ?? '',
        elective_count: tryout?.elective_count ?? 2,
        is_published: tryout?.is_published ?? false,
    });

    const submit = (e) => {
        e.preventDefault();
        tryout
            ? patch(route('admin.tryouts.update', tryout.slug), { preserveScroll: true, onSuccess: () => setDefaults() })
            : post(route('admin.tryouts.store'));
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <div>
                <InputLabel htmlFor="title" value="Judul paket" />
                <TextInput id="title" value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="Tryout TKA SMA Paket 2" required />
                <InputError message={errors.title} className="mt-2" />
            </div>

            <div className="space-y-5">
                <div>
                    <InputLabel htmlFor="slug" value="Slug URL (opsional)" />
                    <TextInput id="slug" value={data.slug} onChange={(e) => setData('slug', e.target.value)} placeholder="dibuat dari judul" />
                    <InputError message={errors.slug} className="mt-2" />
                </div>
                <div>
                    <InputLabel htmlFor="elective_count" value="Jumlah mapel pilihan yang dipilih siswa" />
                    <TextInput
                        id="elective_count"
                        type="number"
                        min={0}
                        max={6}
                        value={data.elective_count}
                        onChange={(e) => setData('elective_count', e.target.value)}
                        required
                    />
                    <InputError message={errors.elective_count} className="mt-2" />
                </div>
            </div>

            <div>
                <InputLabel htmlFor="description" value="Deskripsi" />
                <TextArea id="description" rows={3} value={data.description} onChange={(e) => setData('description', e.target.value)} />
                <InputError message={errors.description} className="mt-2" />
            </div>

            {showPublish && (
                <div>
                    <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                        <Checkbox checked={data.is_published} onChange={(e) => setData('is_published', e.target.checked)} />
                        <span className="text-sm font-medium text-slate-700">Siap dipakai: paket lengkap dan bisa dipilih saat membuat event</span>
                    </label>
                    <InputError message={errors.is_published} className="mt-2" />
                </div>
            )}

            <div className="flex items-center gap-4">
                <PrimaryButton disabled={processing || (tryout && !isDirty)}>{submitLabel}</PrimaryButton>
                {tryout && isDirty && <span className="text-sm text-amber-600">Ada perubahan belum disimpan</span>}
            </div>
        </form>
    );
}

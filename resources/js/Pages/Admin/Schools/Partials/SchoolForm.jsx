import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';

export default function SchoolForm({ school = null, onSaved }) {
    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: school?.name ?? '',
        npsn: school?.npsn ?? '',
        city: school?.city ?? '',
        operator_name: school?.operator_name ?? '',
        operator_email: school?.operator_email ?? '',
    });

    const submit = (e) => {
        e.preventDefault();
        school
            ? put(route('admin.schools.update', school.id), { preserveScroll: true })
            : post(route('admin.schools.store'), { preserveScroll: true, onSuccess: () => (reset(), onSaved?.()) });
    };

    const field = (key, label, props = {}) => (
        <div>
            <InputLabel htmlFor={key} value={label} />
            <TextInput id={key} value={data[key]} onChange={(e) => setData(key, e.target.value)} {...props} />
            <InputError message={errors[key]} className="mt-2" />
        </div>
    );

    return (
        <form onSubmit={submit} className="space-y-5">
            {field('name', 'Nama sekolah', { required: true, placeholder: 'SMA Negeri 1 ...' })}
            <div className="grid gap-5 md:grid-cols-2">
                {field('npsn', 'NPSN (opsional)')}
                {field('city', 'Kota/Kabupaten (opsional)')}
            </div>
            <p className="pt-2 text-sm font-semibold text-slate-700">Akun operator sekolah</p>
            <div className="grid gap-5 md:grid-cols-2">
                {field('operator_name', 'Nama operator', { required: true })}
                {field('operator_email', 'Email login operator', { type: 'email', required: true })}
            </div>
            <PrimaryButton disabled={processing}>{school ? 'Simpan' : 'Tambah sekolah & buat akun'}</PrimaryButton>
        </form>
    );
}

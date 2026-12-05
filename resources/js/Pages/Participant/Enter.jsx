import { ArrowRightIcon, KeyIcon, UserIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';

/** Halaman 1 siswa: nama lengkap + nomor peserta dari kartu peserta. Tanpa akun / password. */
export default function Enter() {
    const { flash } = usePage().props;
    const { data, setData, post, processing, errors } = useForm({ name: '', number: '' });

    const submit = (e) => {
        e.preventDefault();
        post(route('participant.store'));
    };

    return (
        <GuestLayout eyebrow="Masuk ujian" title="Isi nama dan nomor pesertamu." description="Nomor peserta ada di kartu peserta yang dibagikan sekolah. Setelah ini kamu masuk ruang tunggu sampai pengawas memberikan token.">
            <Head title="Masuk Ujian" />

            {flash?.error && <div className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{flash.error}</div>}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <InputLabel htmlFor="name" value="Nama lengkap" />
                    <TextInput
                        id="name"
                        icon={<UserIcon />}
                        placeholder="Sesuai data sekolah"
                        value={data.name}
                        autoComplete="name"
                        isFocused
                        onChange={(e) => setData('name', e.target.value)}
                    />
                    <InputError message={errors.name} className="mt-2" />
                </div>

                <div>
                    <InputLabel htmlFor="number" value="Nomor peserta" />
                    <TextInput
                        id="number"
                        icon={<KeyIcon />}
                        placeholder="Contoh: ABC-234"
                        value={data.number}
                        autoComplete="off"
                        autoCapitalize="characters"
                        className="font-mono uppercase tracking-[0.15em] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal"
                        onChange={(e) => setData('number', e.target.value.toUpperCase())}
                    />
                    <InputError message={errors.number} className="mt-2" />
                    <p className="mt-2 text-sm text-slate-500">Sudah pernah masuk? Pakai nomor yang sama untuk melanjutkan ujianmu, termasuk dari perangkat lain.</p>
                </div>

                <PrimaryButton className="w-full py-4 text-base" disabled={processing}>
                    {processing ? 'Memeriksa...' : 'Lanjut ke ruang tunggu'}
                    {!processing && <ArrowRightIcon />}
                </PrimaryButton>
            </form>

            <p className="mt-6 text-sm text-slate-500">
                Admin atau operator sekolah?{' '}
                <Link href={route('login')} className="font-semibold text-curious-blue hover:text-curious-blue-700">
                    Masuk panel
                </Link>
            </p>
        </GuestLayout>
    );
}

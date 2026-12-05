import Checkbox from '@/Components/Checkbox';
import { EyeIcon, LockIcon, MailIcon } from '@/Components/Icons';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({ email: '', password: '', remember: false });
    const [showPassword, setShowPassword] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout eyebrow="Admin & operator sekolah" title="Masuk ke panel pengelola." description="Kelola event, token, nomor peserta, dan pantau hasil siswa.">
            <Head title="Masuk" />

            {status && <div className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{status}</div>}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <InputLabel htmlFor="email" value="Email" />
                    <TextInput
                        id="email"
                        type="email"
                        icon={<MailIcon />}
                        placeholder="Masukkan email kamu"
                        value={data.email}
                        autoComplete="username"
                        isFocused
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} className="mt-2" />
                </div>

                <div>
                    <div className="flex items-center justify-between gap-3">
                        <InputLabel htmlFor="password" value="Password" />
                        {canResetPassword && (
                            <Link href={route('password.request')} className="mb-2 text-sm font-medium text-curious-blue hover:text-curious-blue-700">
                                Lupa password?
                            </Link>
                        )}
                    </div>
                    <TextInput
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        icon={<LockIcon className="h-5 w-5" />}
                        placeholder="Masukkan password"
                        value={data.password}
                        autoComplete="current-password"
                        onChange={(e) => setData('password', e.target.value)}
                        endIcon={
                            <button
                                type="button"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-curious-blue"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Tampilkan password"
                            >
                                <EyeIcon off={showPassword} />
                            </button>
                        }
                    />
                    <InputError message={errors.password} className="mt-2" />
                </div>

                <label className="flex items-center gap-3 rounded-2xl bg-[#f4f9fd] px-4 py-3 text-sm text-slate-600">
                    <Checkbox name="remember" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} />
                    Ingat saya di perangkat ini
                </label>

                <PrimaryButton className="w-full py-4 text-base" disabled={processing}>
                    {processing ? 'Memproses...' : 'Masuk'}
                </PrimaryButton>
            </form>

            <p className="mt-6 text-sm text-slate-500">
                Siswa?{' '}
                <Link href={route('participant.enter')} className="font-semibold text-curious-blue hover:text-curious-blue-700">
                    Masuk ujian dengan nomor peserta
                </Link>
            </p>
        </GuestLayout>
    );
}

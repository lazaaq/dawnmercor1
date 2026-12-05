import Breadcrumbs from '@/Components/Breadcrumbs';
import SectionHeading from '@/Components/SectionHeading';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

const card = 'rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8';

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout>
            <Head title="Profil" />

            <section className="pb-14 pt-6">
                <Breadcrumbs className="mb-8" items={[{ label: 'Beranda', href: route('dashboard') }, { label: 'Profil' }]} />
                <SectionHeading eyebrow="Akun" title="Profil & keamanan akun" />

                <div className="mt-10 grid gap-6 xl:grid-cols-2">
                    <div className={card}>
                        <UpdateProfileInformationForm mustVerifyEmail={mustVerifyEmail} status={status} />
                    </div>
                    <div className={card}>
                        <UpdatePasswordForm />
                    </div>
                    <div className={`${card} xl:col-span-2`}>
                        <DeleteUserForm className="max-w-xl" />
                    </div>
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

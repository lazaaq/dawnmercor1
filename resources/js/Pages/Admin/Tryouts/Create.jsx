import PageHeader from '@/Components/Admin/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import TryoutForm from './Partials/TryoutForm';

export default function Create({ mandatory = [] }) {
    return (
        <AuthenticatedLayout>
            <Head title="Paket Baru" />

            <section className="pb-14">
                <PageHeader
                    back={route('admin.tryouts.index')}
                    backLabel="Kembali ke Bank Soal"
                    eyebrow="Paket Baru"
                    title="Buat paket tryout"
                    description={`Paket dibuat sebagai draf dan otomatis berisi mapel wajib: ${mandatory.join(', ')}.`}
                />

                <div className="mt-8 max-w-3xl rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                    <TryoutForm submitLabel="Buat paket" showPublish={false} />
                </div>
            </section>
        </AuthenticatedLayout>
    );
}

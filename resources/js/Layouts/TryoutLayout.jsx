import { LockIcon } from '@/Components/Icons';
import { Head } from '@inertiajs/react';

/**
 * Layout minimal untuk sesi pengerjaan tryout: tanpa sidebar, hanya header
 * berisi nama sesi (kiri) dan timer (kanan).
 */
export default function TryoutLayout({ title, headerLeft, headerRight, children }) {
    return (
        <div className="flex min-h-screen flex-col bg-[#f4f9fd] font-poppins text-slate-900" style={{ minHeight: '100dvh' }}>
            <Head title={title} />

            <header className="sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md md:px-8">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-curious-blue/10 text-curious-blue">
                        <LockIcon />
                    </span>
                    {headerLeft ?? <span className="truncate text-sm font-semibold text-slate-700">Sesi Tryout</span>}
                </div>
                {headerRight && <div className="shrink-0">{headerRight}</div>}
            </header>

            <main className="flex-1 px-4 pb-10 pt-5 md:px-10 md:pt-7 lg:px-14 xl:px-20">{children}</main>
        </div>
    );
}

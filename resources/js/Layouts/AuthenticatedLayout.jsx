import AppLogo from '@/Components/AppLogo';
import { ClipboardIcon, HamburgerIcon, SchoolIcon } from '@/Components/Icons';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const navByRole = {
    school: [
        { label: 'Dashboard Sekolah', href: () => route('school.dashboard'), active: ['school.*'], icon: SchoolIcon },
    ],
    superadmin: [
        { label: 'Sekolah', href: () => route('admin.schools.index'), active: ['admin.schools.*', 'admin.events.*'], icon: SchoolIcon },
        { label: 'Bank Soal', href: () => route('admin.tryouts.index'), active: ['admin.tryouts.*', 'admin.sections.*', 'admin.questions.*', 'admin.import.*'], icon: ClipboardIcon },
    ],
};

const roleLabel = { student: 'Siswa', school: 'Operator Sekolah', superadmin: 'Superadmin' };

const isActive = (names) => names.some((name) => route().current(name));

const itemClass = (active) =>
    `flex h-11 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition ${
        active ? 'bg-curious-blue text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)]' : 'text-slate-700 hover:bg-slate-100'
    }`;

function NavList({ onNavigate, role }) {
    return (
        <nav className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1 hide-scrollbar">
            {(navByRole[role] ?? []).map((item) => (
                <Link key={item.label} href={item.href()} onClick={onNavigate} className={itemClass(isActive(item.active))}>
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}

function FlashToast() {
    const { flash } = usePage().props;
    const [visible, setVisible] = useState(null);

    useEffect(() => {
        const message = flash?.error ? { tone: 'error', text: flash.error } : flash?.success ? { tone: 'success', text: flash.success } : null;
        setVisible(message);
        if (!message) return;
        const timer = setTimeout(() => setVisible(null), 4500);
        return () => clearTimeout(timer);
    }, [flash]);

    if (!visible) return null;

    return (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
            <div
                role="status"
                className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-[0_18px_40px_rgba(15,23,42,0.18)] ${
                    visible.tone === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-950 text-white'
                }`}
            >
                <span className="flex-1 leading-6">{visible.text}</span>
                <button onClick={() => setVisible(null)} className="text-white/70 hover:text-white" aria-label="Tutup">
                    ✕
                </button>
            </div>
        </div>
    );
}

export default function AuthenticatedLayout({ header, children, contained = true }) {
    const { auth } = usePage().props;
    const user = auth.user;
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const logout = () => router.post(route('logout'));

    const initial = user?.name?.charAt(0)?.toUpperCase() ?? 'S';
    const onProfile = route().current('profile.*');

    // Profil dibuka lewat foto/nama akun, bukan menu sidebar.
    const accountCard = (
        <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-4">
            <Link
                href={route('profile.edit')}
                title="Profil akun"
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 transition hover:bg-slate-100 ${onProfile ? 'bg-[#eef8ff]' : ''}`}
            >
                <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#13213a_0%,#2a8ac9_100%)] text-sm font-semibold text-white ${
                        onProfile ? 'ring-2 ring-curious-blue ring-offset-2' : ''
                    }`}
                >
                    {initial}
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">{user?.name}</span>
                    <span className="block truncate text-xs text-slate-500">{user?.role === 'student' ? user?.school || 'Siswa' : roleLabel[user?.role]}</span>
                </span>
            </Link>
            <button
                className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                onClick={() => document.getElementById('logout_modal').showModal()}
            >
                Keluar
            </button>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#f4f9fd] font-poppins text-slate-900">
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-30 bg-slate-950/30 backdrop-blur-sm lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
            )}

            {/* Sidebar desktop */}
            <aside
                className={`fixed left-0 top-0 z-40 hidden h-screen w-[280px] flex-col border-r border-slate-200 bg-white px-5 py-6 shadow-[0_18px_60px_rgba(15,23,42,0.08)] transition-all duration-300 lg:flex ${
                    isSidebarOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full'
                }`}
            >
                <div className="flex items-center justify-between">
                    <Link href={auth.home ?? route('dashboard')}>
                        <AppLogo />
                    </Link>
                    <button
                        onClick={() => setIsSidebarOpen(false)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                        title="Tutup Sidebar"
                    >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>
                <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Main Menu</p>
                <NavList role={user?.role} />
                {accountCard}
            </aside>

            {/* Sidebar mobile */}
            <aside
                className={`fixed left-0 top-0 z-40 flex h-screen w-[86%] max-w-xs flex-col border-r border-slate-200 bg-white px-4 pb-6 pt-5 shadow-xl transition-all duration-200 lg:hidden ${
                    isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <Link href={auth.home ?? route('dashboard')} onClick={() => setIsMobileMenuOpen(false)}>
                    <AppLogo />
                </Link>
                <p className="mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Main Menu</p>
                <NavList role={user?.role} onNavigate={() => setIsMobileMenuOpen(false)} />
                {accountCard}
            </aside>

            <div className={`transition-all duration-300 ${isSidebarOpen ? 'lg:pl-[280px]' : 'lg:pl-0'}`}>
                <div className={`sticky top-0 z-20 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur ${isSidebarOpen ? 'lg:hidden' : ''}`}>
                    <div className="flex items-center justify-between gap-3">
                        <button
                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700"
                            onClick={() => {
                                setIsMobileMenuOpen(true);
                                setIsSidebarOpen(true);
                            }}
                            aria-label="Buka menu"
                        >
                            <HamburgerIcon />
                        </button>
                        <Link href={auth.home ?? route('dashboard')}>
                            <AppLogo />
                        </Link>
                        <Link
                            href={route('profile.edit')}
                            title="Profil akun"
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#13213a_0%,#2a8ac9_100%)] text-sm font-semibold text-white"
                        >
                            {initial}
                        </Link>
                    </div>
                </div>

                <main className={contained ? 'px-4 pb-10 pt-5 md:px-10 md:pt-7 lg:px-14 xl:px-20' : ''}>
                    {header && <div className="pb-6 pt-2">{header}</div>}
                    {children}
                </main>
            </div>

            <FlashToast />

            <dialog id="logout_modal" className="modal">
                <div className="modal-box rounded-[30px]">
                    <h3 className="text-lg font-bold">Logout</h3>
                    <p className="py-4 text-slate-600">Apakah kamu ingin keluar dari akun?</p>
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn capitalize">Batal</button>
                        </form>
                        <button className="btn btn-error capitalize text-white" onClick={logout}>
                            Logout
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button>close</button>
                </form>
            </dialog>
        </div>
    );
}

import AppLogo from '@/Components/AppLogo';
import { HamburgerIcon } from '@/Components/Icons';
import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

const links = [
    { label: 'Tentang TKA', href: '#tentang' },
    { label: 'Fitur', href: '#fitur' },
    { label: 'Mata Pelajaran', href: '#mapel' },
    { label: 'FAQ', href: '#faq' },
];

const shellClass =
    'relative overflow-hidden rounded-[30px] border border-white/70 bg-white/80 px-4 py-3 shadow-[0_18px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl md:px-6';

export default function PublicLayout({ children }) {
    const { auth } = usePage().props;
    const [isOpen, setIsOpen] = useState(false);

    const ctas = auth.user ? (
        <Link
            href={route('dashboard')}
            className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_14px_36px_rgba(15,23,42,0.16)] transition hover:bg-slate-800"
        >
            Ke Dashboard
        </Link>
    ) : (
        <>
            <Link
                href={route('login')}
                className="inline-flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
            >
                Admin / Sekolah
            </Link>
            <Link
                href={route('participant.enter')}
                className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_14px_36px_rgba(15,23,42,0.16)] transition hover:bg-slate-800"
            >
                Masuk Ujian
            </Link>
        </>
    );

    return (
        <div className="relative min-h-screen bg-white font-poppins text-slate-900">
            {isOpen && <div className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-sm" onClick={() => setIsOpen(false)} />}
            <div
                className={`fixed inset-x-4 top-24 z-50 rounded-[30px] border border-white/65 bg-white/95 p-4 shadow-[0_28px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl transition-all duration-200 xl:hidden ${
                    isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-6 opacity-0'
                }`}
            >
                <div className="flex flex-col gap-2">
                    {links.map((l) => (
                        <a
                            key={l.label}
                            href={l.href}
                            onClick={() => setIsOpen(false)}
                            className="rounded-2xl px-4 py-3 font-medium text-slate-700 transition hover:bg-[#eef8ff] hover:text-curious-blue"
                        >
                            {l.label}
                        </a>
                    ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">{ctas}</div>
            </div>

            <nav className="fixed top-0 z-50 w-full px-4 pt-4 md:px-14 lg:px-24 xl:px-32">
                <div className={shellClass}>
                    <div className="flex items-center justify-between gap-4">
                        <Link href={route('home')} className="shrink-0">
                            <AppLogo />
                        </Link>
                        <ul className="hidden items-center gap-1 rounded-full border border-white/70 bg-slate-100/75 p-1.5 xl:flex">
                            {links.map((l) => (
                                <li key={l.label}>
                                    <a href={l.href} className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900">
                                        {l.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                        <div className="hidden items-center gap-3 xl:flex">{ctas}</div>
                        <button
                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/85 text-slate-700 transition hover:border-curious-blue hover:text-curious-blue xl:hidden"
                            onClick={() => setIsOpen(!isOpen)}
                            aria-label="Menu"
                        >
                            <HamburgerIcon />
                        </button>
                    </div>
                </div>
            </nav>

            {children}

            <footer className="border-t border-slate-200 bg-[#f8fbff] px-4 py-10 md:px-14 lg:px-24 xl:px-32">
                <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                    <AppLogo />
                    <p className="text-sm text-slate-500">
                        © {new Date().getFullYear()} All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    );
}

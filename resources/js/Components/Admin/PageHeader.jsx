import Breadcrumbs from '@/Components/Breadcrumbs';
import { ChevronIcon } from '@/Components/Icons';
import { Link } from '@inertiajs/react';

/**
 * Header standar semua halaman admin (mengikuti halaman Bank Soal):
 * breadcrumb opsional, eyebrow, judul besar, deskripsi, dan tombol aksi di kanan.
 * `back` (URL) menampilkan tombol kembali di samping judul tanpa menambah tinggi header.
 */
export default function PageHeader({ breadcrumbs = [], back, backLabel = 'Kembali', eyebrow, title, badge, description, actions, wide = false }) {
    return (
        <header className="pt-6">
            {breadcrumbs.length > 0 && <Breadcrumbs className="mb-6" items={breadcrumbs} />}
            <div className="flex flex-wrap items-end justify-between gap-6">
                <div className={`min-w-0 ${wide ? 'flex-1' : 'max-w-3xl'}`}>
                    {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">{eyebrow}</p>}
                    <div className={`${eyebrow ? 'mt-4' : ''} flex flex-wrap items-center gap-3`}>
                        {back && (
                            <Link
                                href={back}
                                title={backLabel}
                                aria-label={backLabel}
                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-curious-blue hover:text-curious-blue"
                            >
                                <ChevronIcon direction="left" className="h-5 w-5" />
                            </Link>
                        )}
                        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">{title}</h1>
                        {badge}
                    </div>
                    {description &&
                        (typeof description === 'string' ? (
                            <p className="mt-5 text-base leading-8 text-slate-600 md:text-lg">{description}</p>
                        ) : (
                            <div className="mt-5 text-base leading-8 text-slate-600 md:text-lg">{description}</div>
                        ))}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
            </div>
        </header>
    );
}

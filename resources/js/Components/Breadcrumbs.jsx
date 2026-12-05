import { Link } from '@inertiajs/react';

export default function Breadcrumbs({ items = [], className = '' }) {
    return (
        <nav className={`flex flex-wrap items-center gap-2 text-sm text-slate-500 ${className}`}>
            {items.map((item, i) => (
                <span key={item.label} className="flex items-center gap-2">
                    {i > 0 && <span className="text-slate-300">/</span>}
                    {item.href ? (
                        <Link href={item.href} className="font-medium transition hover:text-curious-blue">
                            {item.label}
                        </Link>
                    ) : (
                        <span className="font-semibold text-slate-800">{item.label}</span>
                    )}
                </span>
            ))}
        </nav>
    );
}

import { ClockIcon } from '@/Components/Icons';
import { useEffect, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

function remaining(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${d ? `${d} hari ` : ''}${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Hitung mundur masa berlaku token:
 * - berlangsung → sisa waktu sampai event ditutup,
 * - akan datang → waktu sampai token bisa dipakai.
 */
export default function TokenTimer({ status, startsAt, endsAt, className = '' }) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (status !== 'open' && status !== 'upcoming') return undefined;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [status]);

    if (status === 'open') {
        const left = new Date(endsAt).getTime() - now;
        return (
            <span className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${left > 0 ? 'text-emerald-700' : 'text-slate-500'} ${className}`}>
                <ClockIcon className="h-4 w-4" />
                {left > 0 ? `Berlaku ${remaining(left)} lagi` : 'Masa berlaku habis'}
            </span>
        );
    }

    if (status === 'upcoming') {
        const left = new Date(startsAt).getTime() - now;
        return (
            <span className={`inline-flex items-center gap-1.5 font-medium tabular-nums text-sky-700 ${className}`}>
                <ClockIcon className="h-4 w-4" />
                {left > 0 ? `Aktif dalam ${remaining(left)}` : 'Sudah bisa dipakai'}
            </span>
        );
    }

    return null;
}

export default function QuotaBar({ used, quota, unit = 'akun' }) {
    const pct = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0;
    const tone = pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-curious-blue';

    return (
        <div>
            <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-slate-900">
                    {used} / {quota} {unit}
                </span>
                <span className="text-xs text-slate-500">sisa {Math.max(quota - used, 0)}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

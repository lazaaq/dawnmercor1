/** Deretan badge informasi ringkas, mis. [{ value: 7, label: 'mapel' }, { label: 'Pilih 2 mapel pilihan' }]. */
export default function InfoBadges({ items = [], className = '' }) {
    const tones = {
        slate: 'bg-slate-100 text-slate-700',
        blue: 'bg-[#eef8ff] text-curious-blue',
        violet: 'bg-violet-50 text-violet-700',
        emerald: 'bg-emerald-50 text-emerald-700',
        amber: 'bg-amber-50 text-amber-700',
    };

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {items.filter(Boolean).map((item) => (
                <span key={`${item.value ?? ''}${item.label}`} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium ${tones[item.tone ?? 'slate']}`}>
                    {item.value !== undefined && <b className="font-bold">{item.value}</b>}
                    {item.label}
                </span>
            ))}
        </div>
    );
}

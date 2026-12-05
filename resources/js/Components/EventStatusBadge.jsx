const styles = {
    open: ['Berlangsung', 'bg-emerald-50 text-emerald-700'],
    upcoming: ['Akan datang', 'bg-sky-50 text-sky-700'],
    ended: ['Selesai', 'bg-slate-100 text-slate-600'],
    inactive: ['Nonaktif', 'bg-rose-50 text-rose-700'],
};

export default function EventStatusBadge({ status }) {
    const [label, tone] = styles[status] ?? styles.inactive;
    return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}

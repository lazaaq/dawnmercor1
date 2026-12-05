/** Status kesiapan paket soal (bank soal). */
export default function StatusBadge({ published }) {
    return published ? (
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">Siap dipakai</span>
    ) : (
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">Draf</span>
    );
}

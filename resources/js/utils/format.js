export const formatScore = (value) =>
    value === null || value === undefined ? '-' : Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 });

export const formatDate = (iso) =>
    iso
        ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '-';

export const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h ? `${h} jam ${m} menit` : `${m} menit`;
};

export const scoreTone = (score) => {
    if (score === null || score === undefined) return 'text-slate-400';
    if (score >= 80) return 'text-emerald-600';
    if (score >= 60) return 'text-curious-blue';
    if (score >= 40) return 'text-amber-600';
    return 'text-rose-600';
};

/** ISO (UTC) -> nilai <input type="datetime-local"> dalam zona waktu browser. */
export const toLocalInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Nilai datetime-local (waktu browser) -> ISO UTC untuk server. */
export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

/** Hapus tag HTML untuk cuplikan teks. */
export const stripHtml = (html = '') => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

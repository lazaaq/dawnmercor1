import { LockIcon } from '@/Components/Icons';

export default function LockedNotice({ className = '' }) {
    return (
        <div className={`flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800 ${className}`}>
            <LockIcon className="mt-1 h-4 w-4 shrink-0" />
            <p>
                Paket ini sudah dikerjakan peserta. Mapel, soal, dan opsi tidak bisa ditambah atau dihapus. Isi teks, kunci jawaban,
                dan durasi masih bisa diubah. Perubahan kunci hanya berlaku untuk penilaian berikutnya, bukan nilai yang sudah keluar.
            </p>
        </div>
    );
}

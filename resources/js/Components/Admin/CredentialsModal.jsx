import { CheckIcon, CopyIcon } from '@/Components/Icons';
import Modal from '@/Components/Modal';
import { copyText } from '@/utils/clipboard';
import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/**
 * Pop-up akun operator (password sementara dari flash session).
 * Tidak bisa ditutup sebelum info login disalin, karena password hanya tampil sekali.
 */
export default function CredentialsModal() {
    const { credentials } = usePage().props.flash ?? {};
    const [shown, setShown] = useState(null);
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);

    useEffect(() => {
        if (credentials) {
            setShown(credentials);
            setCopied(false);
            setCopyFailed(false);
        }
    }, [credentials]);

    if (!shown) return null;

    const text = `Akun operator ${shown.school}\nLogin: ${window.location.origin}/login\nEmail: ${shown.email}\nPassword: ${shown.password}`;

    const copy = async () => {
        const ok = await copyText(text);
        ok ? setCopied(true) : setCopyFailed(true);
    };

    return (
        <Modal show maxWidth="lg" closeable={copied} onClose={() => setShown(null)}>
            <div className="p-6">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">{shown.reset ? 'Password baru' : 'Akun dibuat'}</p>
                <h2 className="mt-2 text-xl font-semibold text-slate-950">Akun operator {shown.school}</h2>
                <p className="mt-2 text-[15px] leading-7 text-slate-600">Password hanya tampil sekali. Salin lalu kirim ke operator sekolah dan minta mereka menggantinya di menu Profil.</p>

                <dl className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4 text-[15px]">
                    <div>
                        <dt className="text-sm text-slate-500">Email login</dt>
                        <dd className="select-all font-mono font-semibold text-slate-900">{shown.email}</dd>
                    </div>
                    <div>
                        <dt className="text-sm text-slate-500">Password sementara</dt>
                        <dd className="select-all font-mono text-xl font-bold tracking-wider text-slate-950">{shown.password}</dd>
                    </div>
                </dl>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={copy}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                            copied ? 'bg-emerald-50 text-emerald-700' : 'bg-curious-blue text-white hover:bg-curious-blue-700'
                        }`}
                    >
                        {copied ? <CheckIcon /> : <CopyIcon />} {copied ? 'Info login tersalin' : 'Salin info login'}
                    </button>
                    <button
                        type="button"
                        disabled={!copied}
                        onClick={() => setShown(null)}
                        title={copied ? '' : 'Salin info login terlebih dahulu'}
                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Selesai
                    </button>
                </div>
                {!copied && !copyFailed && <p className="mt-3 text-sm text-amber-700">Salin info login dulu sebelum menutup pop-up ini.</p>}
                {!copied && copyFailed && (
                    <label className="mt-3 flex items-start gap-2 text-sm text-amber-800">
                        <input type="checkbox" className="checkbox checkbox-sm mt-0.5" onChange={(e) => setCopied(e.target.checked)} />
                        Browser tidak mengizinkan salin otomatis. Salin email dan password di atas secara manual, lalu centang di sini.
                    </label>
                )}
            </div>
        </Modal>
    );
}

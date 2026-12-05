import { useRef } from 'react';

/**
 * Tombol yang membuka dialog konfirmasi (daisyUI modal) sebelum menjalankan aksi.
 */
export default function ConfirmAction({ title, message, confirmLabel = 'Hapus', tone = 'error', onConfirm, className = '', children, disabled }) {
    const dialog = useRef(null);

    return (
        <>
            <button type="button" className={className} disabled={disabled} onClick={() => dialog.current?.showModal()}>
                {children}
            </button>
            <dialog ref={dialog} className="modal">
                <div className="modal-box rounded-[30px]">
                    <h3 className="text-lg font-bold text-slate-950">{title}</h3>
                    <div className="py-4 text-sm leading-6 text-slate-600">{message}</div>
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn capitalize">Batal</button>
                        </form>
                        <button
                            type="button"
                            className={`btn capitalize text-white ${tone === 'error' ? 'btn-error' : 'btn-primary'}`}
                            onClick={() => {
                                dialog.current?.close();
                                onConfirm();
                            }}
                        >
                            {confirmLabel}
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button>close</button>
                </form>
            </dialog>
        </>
    );
}

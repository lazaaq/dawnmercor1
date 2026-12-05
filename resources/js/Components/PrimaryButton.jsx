export default function PrimaryButton({ className = '', disabled, children, ...props }) {
    return (
        <button
            {...props}
            disabled={disabled}
            className={
                'inline-flex items-center justify-center rounded-2xl bg-curious-blue px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ' +
                className
            }
        >
            {children}
        </button>
    );
}

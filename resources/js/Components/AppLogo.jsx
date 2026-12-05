import logo from '@/images/logo.jpg';

export default function AppLogo({ className = '', light = false }) {
    return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
            <img src={logo} alt="Logo Tryout TKA" className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-0.5 shadow-[0_6px_16px_rgba(42,138,201,0.2)]" />
            <span className={`text-base font-bold leading-tight ${light ? 'text-white' : 'text-slate-950'}`}>Tryout TKA</span>
        </span>
    );
}

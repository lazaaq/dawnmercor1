import AppLogo from '@/Components/AppLogo';
import IllusAuth from '@/images/illus-auth.png';
import { Link } from '@inertiajs/react';

const highlights = [
    'Simulasi 3 mapel wajib + 2 mapel pilihan seperti TKA asli',
    'Timer per mata pelajaran & jawaban tersimpan otomatis',
    'Nilai per mapel dan pembahasan lengkap untuk setiap soal',
];

export default function GuestLayout({ eyebrow, title, description, children }) {
    return (
        <div className="relative min-h-screen overflow-hidden bg-[#f4f9fd] font-poppins">
            <div className="absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(circle_at_top_left,_rgba(42,138,201,0.24),_transparent_36%),radial-gradient(circle_at_85%_18%,_rgba(84,203,255,0.2),_transparent_24%),linear-gradient(180deg,_#eaf6ff_0%,_#f4f9fd_58%,_#ffffff_100%)]" />

            <div className="relative grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
                <section className="relative flex items-center px-4 py-10 md:px-10 lg:px-14 xl:px-20">
                    <div className="mx-auto w-full max-w-xl rounded-[34px] border border-white/70 bg-white/90 p-7 shadow-[0_30px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-10">
                        <Link href="/" className="inline-flex">
                            <AppLogo />
                        </Link>

                        {title && (
                            <div className="mt-8">
                                {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.28em] text-curious-blue">{eyebrow}</p>}
                                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">{title}</h1>
                                {description && <p className="mt-4 text-base leading-8 text-slate-600">{description}</p>}
                            </div>
                        )}

                        <div className="mt-8">{children}</div>
                    </div>
                </section>

                <section className="relative hidden overflow-hidden lg:flex lg:items-center lg:px-8 lg:py-10 xl:px-12">
                    <div className="absolute inset-0 bg-[linear-gradient(135deg,#0f4f82_0%,#2a8ac9_46%,#87d4ef_100%)]" />
                    <div className="absolute left-[-60px] top-16 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
                    <div className="absolute bottom-0 right-[-40px] h-80 w-80 rounded-full bg-[#b5ebff]/20 blur-3xl" />

                    <div className="relative z-10 mx-auto grid w-full max-w-2xl gap-8">
                        <div className="max-w-xl text-white">
                            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white/70">Tes Kemampuan Akademik</p>
                            <h2 className="mt-4 text-4xl font-semibold leading-tight">Latihan terarah, lebih siap menghadapi TKA.</h2>
                            <p className="mt-5 text-base leading-8 text-white/80">
                                Kerjakan tryout dengan format dan durasi yang mendekati ujian sebenarnya, lalu pelajari pembahasannya.
                            </p>
                        </div>

                        <div className="rounded-[34px] border border-white/15 bg-white/10 p-6 backdrop-blur">
                            <img src={IllusAuth} alt="Ilustrasi belajar" className="mx-auto h-[260px] object-contain" />
                        </div>

                        <div className="grid gap-4">
                            {highlights.map((item) => (
                                <div key={item} className="rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-sm text-white backdrop-blur">
                                    {item}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

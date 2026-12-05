import { FlagIcon } from '@/Components/Icons';
import TryoutLayout from '@/Layouts/TryoutLayout';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Timer
// ─────────────────────────────────────────────────────────────────────────────

function useCountdown(secondsLeft, onExpired) {
    const deadline = useMemo(() => Date.now() + Math.max(secondsLeft, 0) * 1000, [secondsLeft]);
    const [remaining, setRemaining] = useState(Math.max(secondsLeft, 0));
    const expiredRef = useRef(false);

    useEffect(() => {
        expiredRef.current = false;
        const tick = () => {
            const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
            setRemaining(left);
            if (left === 0 && !expiredRef.current) {
                expiredRef.current = true;
                onExpired();
            }
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deadline]);

    return remaining;
}

const pad = (v) => String(v).padStart(2, '0');
const formatClock = (s) => `${pad(Math.floor(s / 3600))} : ${pad(Math.floor((s % 3600) / 60))} : ${pad(s % 60)}`;

// ─────────────────────────────────────────────────────────────────────────────
// Overlays
// ─────────────────────────────────────────────────────────────────────────────

function WarningIcon({ tone }) {
    return (
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <path
                    d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </span>
    );
}

function Overlay({ z = 'z-[9998]', border, children }) {
    return (
        <div className={`fixed inset-0 ${z} flex items-center justify-center bg-slate-950/70 backdrop-blur-sm`}>
            <div className={`mx-4 w-full max-w-md rounded-3xl border ${border} bg-white p-8 shadow-2xl`}>{children}</div>
        </div>
    );
}

function FullscreenWarning({ onReenter }) {
    return (
        <Overlay z="z-[9999]" border="border-rose-200">
            <div className="flex items-center gap-3">
                <WarningIcon tone="bg-rose-100 text-rose-500" />
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Mode Layar Penuh Ditutup</h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Timer tetap berjalan.</p>
                </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-600">Kerjakan tryout dalam mode layar penuh agar fokus seperti ujian sebenarnya.</p>
            <button
                onClick={onReenter}
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-curious-blue text-sm font-bold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700"
            >
                Kembali ke Layar Penuh
            </button>
        </Overlay>
    );
}

function TabSwitchWarning({ onDismiss }) {
    return (
        <Overlay border="border-amber-200">
            <div className="flex items-center gap-3">
                <WarningIcon tone="bg-amber-100 text-amber-500" />
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Hei, Fokus Dulu!</h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Timer tryout terus berjalan.</p>
                </div>
            </div>
            <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3">
                <p className="text-sm leading-7 text-amber-800">
                    <strong>Ingat</strong> — tryout ini menyimulasikan TKA yang sesungguhnya. Mencari jawaban di luar membuat hasilnya tidak mencerminkan kemampuan aslimu.
                </p>
            </div>
            <button
                onClick={onDismiss}
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-amber-500 text-sm font-bold text-white shadow-[0_14px_30px_rgba(245,158,11,0.24)] transition hover:bg-amber-600"
            >
                Oke, Saya Fokus!
            </button>
        </Overlay>
    );
}

function NavGuardWarning({ onStay, onLeave }) {
    return (
        <Overlay z="z-[9997]" border="border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Keluar dari Sesi Tryout?</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
                Sesi akan <strong>tetap berjalan</strong> di server dan timer tidak berhenti. Jawaban yang sudah dipilih tersimpan, tapi kamu harus kembali untuk menyelesaikannya.
            </p>
            <div className="mt-6 flex gap-3">
                <button
                    onClick={onStay}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-curious-blue text-sm font-bold text-white transition hover:bg-curious-blue-700"
                >
                    Tetap di Sini
                </button>
                <button
                    onClick={onLeave}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                    Keluar
                </button>
            </div>
        </Overlay>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function Test({ attempt, section, sections, questions: initialQuestions, secondsLeft }) {
    const [questions, setQuestions] = useState(() => initialQuestions.map((q) => ({ ...q, selected: q.selected ?? [] })));
    const [active, setActive] = useState(1);
    const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isTimeUp, setIsTimeUp] = useState(false);

    const [showFsWarning, setShowFsWarning] = useState(false);
    const [showTabWarning, setShowTabWarning] = useState(false);
    const [showNavGuard, setShowNavGuard] = useState(false);

    const pendingNavRef = useRef(null);
    const isReadyRef = useRef(false);
    const wasFullscreenRef = useRef(false);
    const allowLeaveRef = useRef(false);
    const pendingSaves = useRef(new Set());

    const current = questions.find((q) => q.no === active) ?? questions[0];
    const answeredCount = questions.filter((q) => q.selected.length > 0).length;
    const flaggedCount = questions.filter((q) => q.flagged).length;
    const progressPercent = Math.round((answeredCount / Math.max(questions.length, 1)) * 100);

    const answerUrl = route('attempts.answer', [attempt.id, section.id]);
    const finishUrl = route('attempts.finish', [attempt.id, section.id]);

    // ── Submit ────────────────────────────────────────────────────────────
    const submitSection = useCallback(async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        // Tunggu autosave yang masih berjalan agar jawaban terakhir ikut dinilai.
        await Promise.allSettled([...pendingSaves.current]);
        allowLeaveRef.current = true;
        if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
        router.post(finishUrl, {}, { onFinish: () => setIsSubmitting(false) });
    }, [finishUrl, isSubmitting]);

    const remaining = useCountdown(secondsLeft, () => {
        setIsTimeUp(true);
    });

    useEffect(() => {
        if (isTimeUp) {
            const t = setTimeout(submitSection, 2500);
            return () => clearTimeout(t);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isTimeUp]);

    // ── Autosave ──────────────────────────────────────────────────────────
    // Simpan berurutan per soal supaya klik cepat tidak tiba di server dalam urutan terbalik.
    const queues = useRef({});
    const persist = useCallback(
        (question) => {
            setSaveState('saving');
            const previous = queues.current[question.id] ?? Promise.resolve();
            const request = previous
                .catch(() => {})
                .then(() => axios.put(answerUrl, { question_id: question.id, option_ids: question.selected, flagged: question.flagged }))
                .then(() => setSaveState(pendingSaves.current.size > 1 ? 'saving' : 'saved'))
                .catch((err) => {
                    setSaveState('error');
                    if (err.response?.status === 422) {
                        // Sesi berakhir di server (mis. waktu habis) → muat ulang status.
                        allowLeaveRef.current = true;
                        router.visit(route('attempts.play', attempt.id));
                    }
                })
                .finally(() => pendingSaves.current.delete(request));
            queues.current[question.id] = request;
            pendingSaves.current.add(request);
        },
        [answerUrl, attempt.id],
    );

    const updateQuestion = (no, updater) => {
        const updated = updater(questions.find((q) => q.no === no));
        setQuestions((prev) => prev.map((q) => (q.no === no ? updated : q)));
        persist(updated);
    };

    const choose = (optionId) => {
        if (isTimeUp) return;
        updateQuestion(current.no, (q) => {
            if (q.type === 'complex') {
                const has = q.selected.includes(optionId);
                return { ...q, selected: has ? q.selected.filter((id) => id !== optionId) : [...q.selected, optionId] };
            }
            return { ...q, selected: q.selected[0] === optionId ? [] : [optionId] };
        });
    };

    const toggleFlag = () => updateQuestion(current.no, (q) => ({ ...q, flagged: !q.flagged }));

    const move = (delta) => setActive((prev) => Math.min(Math.max(prev + delta, 1), questions.length));

    // ── Security (porting dari campus-today) ──────────────────────────────
    useEffect(() => {
        const t = setTimeout(() => (isReadyRef.current = true), 1000);
        document.documentElement.requestFullscreen?.().then(() => (wasFullscreenRef.current = true)).catch(() => {});
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
        const onFs = () => {
            if (document.fullscreenElement) wasFullscreenRef.current = true;
            else if (isReadyRef.current && wasFullscreenRef.current && !allowLeaveRef.current) setShowFsWarning(true);
        };
        const onVisibility = () => {
            if (document.hidden && isReadyRef.current && !allowLeaveRef.current) setShowTabWarning(true);
        };
        const onBeforeUnload = (e) => {
            if (allowLeaveRef.current) return;
            e.preventDefault();
            e.returnValue = '';
        };
        const onKeyDown = (e) => {
            const meta = e.ctrlKey || e.metaKey;
            if (e.key === 'F12' || (meta && e.shiftKey && ['i', 'I', 'j', 'J', 'c', 'C'].includes(e.key)) || (meta && ['u', 'U'].includes(e.key))) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        const block = (e) => e.preventDefault();

        document.addEventListener('fullscreenchange', onFs);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('beforeunload', onBeforeUnload);
        document.addEventListener('keydown', onKeyDown, true);
        document.addEventListener('contextmenu', block);
        document.addEventListener('copy', block);
        document.addEventListener('cut', block);

        const removeGuard = router.on('before', (event) => {
            if (allowLeaveRef.current) return true;
            pendingNavRef.current = event.detail?.visit;
            setShowNavGuard(true);
            return false;
        });

        return () => {
            document.removeEventListener('fullscreenchange', onFs);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('beforeunload', onBeforeUnload);
            document.removeEventListener('keydown', onKeyDown, true);
            document.removeEventListener('contextmenu', block);
            document.removeEventListener('copy', block);
            document.removeEventListener('cut', block);
            removeGuard();
        };
    }, []);

    const reenterFullscreen = async () => {
        try {
            await document.documentElement.requestFullscreen();
        } catch {
            /* browser menolak — tetap tutup overlay */
        }
        setShowFsWarning(false);
    };

    const leave = () => {
        setShowNavGuard(false);
        const visit = pendingNavRef.current;
        pendingNavRef.current = null;
        allowLeaveRef.current = true;
        window.location.href = visit?.url?.href ?? route('home');
    };

    const openSubmitDialog = () => document.getElementById(answeredCount < questions.length || flaggedCount ? 'unanswered_modal' : 'confirm_modal').showModal();

    const isLastSection = section.index === section.total;
    const isUrgent = remaining < 300;

    const headerLeft = (
        <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
                {section.name} <span className="font-medium text-slate-400">· Sesi {section.index}/{section.total}</span>
            </p>
            <p className="text-xs text-slate-500">
                {answeredCount}/{questions.length} terjawab ·{' '}
                <span className={saveState === 'error' ? 'text-rose-500' : 'text-slate-400'}>
                    {saveState === 'saving' ? 'Menyimpan…' : saveState === 'saved' ? 'Tersimpan' : saveState === 'error' ? 'Gagal menyimpan' : 'Autosave aktif'}
                </span>
            </p>
        </div>
    );

    const headerRight = (
        <div className={`rounded-xl border px-3 py-2 text-right ${isUrgent ? 'border-rose-200 bg-rose-50' : 'border-curious-blue/25 bg-[#eef8ff]'}`}>
            <p className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${isUrgent ? 'text-rose-500' : 'text-curious-blue'}`}>Waktu Tersisa</p>
            <p className={`mt-0.5 text-base font-bold tabular-nums ${isUrgent ? 'animate-pulse text-rose-600' : 'text-slate-900'}`}>{formatClock(remaining)}</p>
        </div>
    );

    return (
        <>
            {showFsWarning && <FullscreenWarning onReenter={reenterFullscreen} />}
            {showTabWarning && !showFsWarning && <TabSwitchWarning onDismiss={() => setShowTabWarning(false)} />}
            {showNavGuard && <NavGuardWarning onStay={() => setShowNavGuard(false)} onLeave={leave} />}

            {isTimeUp && (
                <Overlay z="z-[10000]" border="border-rose-200">
                    <h3 className="text-lg font-bold uppercase text-rose-500">Waktu Habis</h3>
                    <p className="py-4 text-slate-600">
                        Waktu sesi {section.name} sudah habis. Jawabanmu sedang dikirim{isLastSection ? ' dan dinilai' : ', lalu lanjut ke sesi berikutnya'}…
                    </p>
                    <span className="loading loading-dots loading-md text-curious-blue" />
                </Overlay>
            )}

            <TryoutLayout title={`${section.name} - ${attempt.tryout_title}`} headerLeft={headerLeft} headerRight={headerRight}>
                {/* Progress sesi */}
                <div className="mb-6 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                    <div className="flex flex-wrap items-center gap-2">
                        {sections.map((s) => (
                            <span
                                key={s.id}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                                    s.status === 'current' ? 'bg-curious-blue text-white' : s.status === 'done' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                                }`}
                            >
                                {s.status === 'done' ? '✓ ' : ''}
                                {s.name}
                            </span>
                        ))}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                        <span>
                            Terjawab: <span className="font-semibold text-curious-blue">{answeredCount}</span>
                        </span>
                        <span>
                            Belum dijawab: <span className="font-semibold text-slate-900">{questions.length - answeredCount}</span>
                        </span>
                        <span>
                            Ragu-ragu: <span className="font-semibold text-amber-600">{flaggedCount}</span>
                        </span>
                        <span className="ml-auto text-xs text-slate-400">{progressPercent}%</span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-curious-blue transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
                    {/* Panel soal */}
                    <div className="order-2 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm md:p-8 lg:order-1">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xl font-bold text-slate-900 md:text-2xl">Soal {current?.no}</p>
                            <div className="flex items-center gap-2">
                                <span className={`rounded-xl px-3 py-1 text-sm font-semibold ${current?.type === 'complex' ? 'bg-violet-50 text-violet-700' : 'bg-[#eef8ff] text-curious-blue'}`}>
                                    {current?.type === 'complex' ? 'PG Kompleks' : 'Pilihan Ganda'}
                                </span>
                                <button
                                    type="button"
                                    onClick={toggleFlag}
                                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-sm font-semibold transition ${
                                        current?.flagged ? 'border-amber-400 bg-amber-400 text-white' : 'border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600'
                                    }`}
                                >
                                    <FlagIcon /> Ragu-ragu
                                </button>
                            </div>
                        </div>

                        {current?.stimulus && (
                            <div
                                className="soal-content mt-6 max-h-[320px] select-none overflow-y-auto rounded-2xl border border-slate-100 bg-[#f8fbff] p-5 text-sm leading-7 text-slate-700 md:p-6"
                                dangerouslySetInnerHTML={{ __html: current.stimulus }}
                            />
                        )}

                        <div
                            className="soal-content mt-6 select-none rounded-2xl border border-slate-100 bg-[#fafcff] p-5 text-base font-medium leading-relaxed text-slate-700 md:p-6"
                            dangerouslySetInnerHTML={{ __html: current?.body || '' }}
                        />

                        {current?.type === 'complex' && <p className="mt-4 text-sm font-medium text-violet-600">Pilih semua jawaban yang benar (bisa lebih dari satu).</p>}

                        <div className="mt-6 grid gap-4">
                            {current?.options.map((option, index) => {
                                const selected = current.selected.includes(option.id);
                                return (
                                    <button
                                        type="button"
                                        key={option.id}
                                        onClick={() => choose(option.id)}
                                        className={`rounded-2xl border px-5 py-4 text-left transition-all duration-200 ${
                                            selected
                                                ? 'translate-x-2 border-curious-blue bg-curious-blue text-white shadow-md shadow-curious-blue/20'
                                                : 'border-slate-200 bg-white text-slate-700 hover:translate-x-1 hover:border-curious-blue/40 hover:bg-[#f8fbff]'
                                        }`}
                                    >
                                        <div className="flex items-start">
                                            <span
                                                className={`mr-4 flex h-8 w-8 shrink-0 items-center justify-center text-sm font-bold ${current.type === 'complex' ? 'rounded-md' : 'rounded-lg'} ${
                                                    selected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                                }`}
                                            >
                                                {current.type === 'complex' ? (selected ? '✓' : '') : String.fromCharCode(65 + index)}
                                            </span>
                                            <span className="soal-content mt-1" dangerouslySetInnerHTML={{ __html: option.body }} />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
                            <button
                                type="button"
                                className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                onClick={() => move(-1)}
                                disabled={active === 1}
                            >
                                &laquo; Sebelumnya
                            </button>
                            <div className="flex flex-wrap items-center gap-3">
                                {active === questions.length && (
                                    <button
                                        type="button"
                                        className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-500 px-8 text-sm font-bold text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-1 hover:bg-emerald-600"
                                        onClick={openSubmitDialog}
                                    >
                                        Selesai
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="inline-flex h-12 items-center justify-center rounded-xl bg-curious-blue px-6 text-sm font-bold text-white shadow-[0_14px_30px_rgba(42,138,201,0.24)] transition hover:bg-curious-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    onClick={() => move(1)}
                                    disabled={active === questions.length}
                                >
                                    Selanjutnya &raquo;
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Navigasi soal */}
                    <div className="order-1 h-fit rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-[89px] lg:order-2">
                        <div className="mb-4 flex items-center justify-between px-2">
                            <p className="text-xs font-bold uppercase tracking-[0.2em] text-curious-blue">Navigasi Soal</p>
                            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">{questions.length} Soal</span>
                        </div>
                        <div className="hide-scrollbar grid max-h-[calc(100vh_-_360px)] grid-cols-5 gap-2.5 overflow-y-auto p-1.5 lg:grid-cols-4">
                            {questions.map((q) => (
                                <button
                                    type="button"
                                    key={q.id}
                                    onClick={() => setActive(q.no)}
                                    className={`relative inline-flex h-12 w-full items-center justify-center rounded-2xl border text-base font-bold transition-all duration-200 ${
                                        q.flagged
                                            ? 'border-amber-400 bg-amber-400 text-white'
                                            : q.selected.length
                                              ? 'border-curious-blue bg-curious-blue text-white shadow-md shadow-curious-blue/20'
                                              : 'border-slate-200 bg-white text-slate-700 hover:border-curious-blue/40 hover:bg-slate-50'
                                    } ${active === q.no ? 'scale-105 ring-4 ring-curious-blue/30' : ''}`}
                                >
                                    {q.no}
                                </button>
                            ))}
                        </div>
                        <div className="mt-4 flex flex-wrap gap-3 px-2 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-curious-blue" /> Dijawab</span>
                            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-400" /> Ragu</span>
                            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-slate-300" /> Kosong</span>
                        </div>
                        <button
                            type="button"
                            onClick={openSubmitDialog}
                            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:bg-emerald-600"
                        >
                            {isLastSection ? 'Kumpulkan & Selesai' : 'Kumpulkan Sesi Ini'}
                        </button>
                    </div>
                </div>

                <dialog id="unanswered_modal" className="modal">
                    <div className="modal-box rounded-3xl border border-slate-200">
                        <h3 className="text-lg font-bold uppercase text-amber-600">Perhatian</h3>
                        <p className="py-4 text-slate-600">
                            Masih ada <strong>{questions.length - answeredCount}</strong> soal belum dijawab
                            {flaggedCount ? (
                                <>
                                    {' '}dan <strong>{flaggedCount}</strong> soal ditandai ragu-ragu
                                </>
                            ) : null}
                            . Sesi yang sudah dikumpulkan tidak bisa dibuka lagi. Tetap kumpulkan?
                        </p>
                        <div className="modal-action">
                            <form method="dialog">
                                <button className="btn capitalize">Kembali</button>
                            </form>
                            <button className="btn bg-curious-blue capitalize text-white hover:bg-curious-blue-700" onClick={submitSection} disabled={isSubmitting}>
                                {isSubmitting ? 'Mengirim...' : 'Kumpulkan'}
                            </button>
                        </div>
                    </div>
                </dialog>

                <dialog id="confirm_modal" className="modal">
                    <div className="modal-box rounded-3xl border border-slate-200">
                        <h3 className="text-lg font-bold uppercase text-curious-blue">Konfirmasi</h3>
                        <p className="py-4 text-slate-600">
                            Kumpulkan jawaban sesi {section.name}? {isLastSection ? 'Ini sesi terakhir, nilai akan langsung dihitung.' : 'Kamu akan lanjut ke sesi berikutnya.'}
                        </p>
                        <div className="modal-action">
                            <form method="dialog">
                                <button className="btn capitalize">Batal</button>
                            </form>
                            <button className="btn bg-emerald-500 capitalize text-white hover:bg-emerald-600" onClick={submitSection} disabled={isSubmitting}>
                                {isSubmitting ? 'Mengirim...' : 'Kumpulkan'}
                            </button>
                        </div>
                    </div>
                </dialog>
            </TryoutLayout>
        </>
    );
}

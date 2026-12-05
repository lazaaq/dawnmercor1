<?php

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureParticipant;
use App\Models\Attempt;
use App\Models\Event;
use App\Models\Participant;
use App\Services\AttemptService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Alur siswa tanpa akun:
 * 1. Halaman masuk: nama lengkap + nomor peserta (dari kartu peserta).
 * 2. Ruang tunggu: pilih mapel pilihan, lalu masukkan token yang dibacakan pengawas -> ujian dimulai.
 * Masuk lagi dengan nomor yang sama (mis. pindah perangkat) langsung melanjutkan ujian.
 */
class ParticipantController extends Controller
{
    public function __construct(protected AttemptService $attempts) {}

    public function create(Request $request): Response|RedirectResponse
    {
        if ($request->session()->has(EnsureParticipant::SESSION_KEY)) {
            return redirect()->route('participant.waiting');
        }

        return Inertia::render('Participant/Enter');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'number' => ['required', 'string', 'max:20'],
        ], [], ['name' => 'nama lengkap', 'number' => 'nomor peserta']);

        $participant = Participant::with('event', 'attempt:id,participant_id,status')
            ->where('number', Participant::normalizeNumber($data['number']))
            ->first();

        if (! $participant) {
            throw ValidationException::withMessages(['number' => 'Nomor peserta tidak ditemukan. Periksa kembali kartu pesertamu.']);
        }

        // Tanpa attempt, peserta hanya boleh masuk selama event masih bisa diikuti.
        if (! $participant->attempt && in_array($participant->event->status(), ['ended', 'inactive'], true)) {
            throw ValidationException::withMessages(['number' => $participant->event->status() === 'ended'
                ? 'Event untuk nomor peserta ini sudah berakhir.'
                : 'Event untuk nomor peserta ini sedang dinonaktifkan penyelenggara.']);
        }

        $isReentry = $participant->entered_at !== null;
        $participant->fill([
            // Nama dikunci sejak pertama kali masuk; ejaan berbeda saat masuk ulang diabaikan.
            'name' => $participant->name ?? str($data['name'])->squish()->title()->toString(),
            'entered_at' => $participant->entered_at ?? now(),
            'last_entered_at' => now(),
            'reentries' => $participant->reentries + ($isReentry ? 1 : 0),
        ])->save();

        $request->session()->regenerate();
        $request->session()->put(EnsureParticipant::SESSION_KEY, $participant->id);

        return $this->continue($participant->attempt)
            ?? redirect()->route('participant.waiting');
    }

    public function waiting(Request $request): Response|RedirectResponse
    {
        $participant = $this->participant($request);
        if ($redirect = $this->continue($participant->attempt()->first(['id', 'participant_id', 'status']))) {
            return $redirect;
        }

        $event = $participant->event->load('school:id,name', 'tryout');
        $sections = $event->tryout->sections()->with('subject')->withCount('questions')->get();

        return Inertia::render('Participant/Waiting', [
            'participant' => $participant->only(['name', 'number']),
            'event' => [
                'name' => $event->name,
                'description' => $event->description,
                'school' => $event->school->name,
                'starts_at' => $event->starts_at,
                'ends_at' => $event->ends_at,
                'status' => $event->status(),
                'elective_count' => $event->tryout->elective_count,
            ],
            'mandatory' => $sections->filter(fn ($s) => $s->subject->is_mandatory)->values()->map(fn ($s) => $this->sectionData($s)),
            'electives' => $sections->filter(fn ($s) => ! $s->subject->is_mandatory)->values()->map(fn ($s) => $this->sectionData($s)),
        ]);
    }

    public function start(Request $request): RedirectResponse
    {
        $participant = $this->participant($request);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30'],
            'electives' => ['array'],
            'electives.*' => ['integer'],
        ], [], ['code' => 'token']);

        if (Event::normalizeCode($data['code']) !== $participant->event->code) {
            throw ValidationException::withMessages(['code' => 'Token salah. Tunggu pengawas membacakan token ujian.']);
        }

        $attempt = $this->attempts->start($participant, $data['electives'] ?? []);

        return redirect()->route('attempts.play', $attempt);
    }

    /** "Bukan saya" / selesai: hapus sesi peserta dari perangkat ini. */
    public function leave(Request $request): RedirectResponse
    {
        $request->session()->forget(EnsureParticipant::SESSION_KEY);
        $request->session()->regenerate();

        return redirect()->route('participant.enter');
    }

    private function participant(Request $request): Participant
    {
        return $request->attributes->get('participant');
    }

    /** Peserta yang sudah mulai langsung dibawa ke ujian / hasilnya. */
    private function continue(?Attempt $attempt): ?RedirectResponse
    {
        return $attempt ? redirect()->route($attempt->isFinished() ? 'attempts.result' : 'attempts.play', $attempt) : null;
    }

    private function sectionData($section): array
    {
        return [
            'subject_id' => $section->subject_id,
            'name' => $section->subject->name,
            'group' => $section->subject->group,
            'duration_minutes' => $section->duration_minutes,
            'questions_count' => $section->questions_count,
        ];
    }
}

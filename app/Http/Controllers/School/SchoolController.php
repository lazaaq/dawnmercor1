<?php

namespace App\Http\Controllers\School;

use App\Http\Controllers\Controller;
use App\Models\Attempt;
use App\Models\Event;
use App\Models\School;
use App\Services\EventResults;
use App\Services\ScoreRecap;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Panel operator sekolah: event & token, hasil siswa, ranking internal, ekspor CSV. */
class SchoolController extends Controller
{
    public function __construct(protected EventResults $results) {}

    public function dashboard(Request $request): Response
    {
        $school = $this->school($request);

        $events = $school->events()
            ->withCount([
                'attempts',
                'attempts as finished_count' => fn ($q) => $q->where('status', Attempt::FINISHED),
            ])
            ->withAvg(['attempts as average' => fn ($q) => $q->where('status', Attempt::FINISHED)], 'score')
            ->latest('starts_at')
            ->get()
            ->map(fn (Event $e) => [
                ...$e->only(['slug', 'name', 'description', 'starts_at', 'ends_at', 'code', 'quota', 'proctor_quota']),
                'capacity' => $e->capacity(),
                'status' => $e->status(),
                'used' => $e->attempts_count,
                'finished' => $e->finished_count,
                'average' => $e->average !== null ? round((float) $e->average, 2) : null,
            ]);

        return Inertia::render('School/Dashboard', [
            'school' => $school->only(['name', 'npsn', 'city']),
            'events' => $events,
        ]);
    }

    public function event(Request $request, Event $event): Response
    {
        $school = $this->school($request);
        $this->authorizeEvent($school, $event);
        [$subjects, $rows] = $this->results->rows($event);

        return Inertia::render('School/Event', [
            'school' => $school->only(['name']),
            'event' => [...$event->only(['slug', 'name', 'starts_at', 'ends_at', 'code', 'quota', 'proctor_quota']), 'status' => $event->status(), 'capacity' => $event->capacity()],
            'used' => $rows->count(),
            'subjects' => $subjects,
            'rows' => $rows,
        ]);
    }

    /** Kartu nomor peserta siap cetak untuk dibagikan ke siswa. */
    public function cards(Request $request, Event $event): Response
    {
        $this->authorizeEvent($this->school($request), $event);

        return Inertia::render('Participant/Cards', [
            ...$this->results->cards($event),
            'back' => route('school.events.show', $event),
        ]);
    }

    /** Rekap nilai event milik sekolah ini dalam JSON. */
    public function recap(Request $request, Event $event, ScoreRecap $recap): JsonResponse
    {
        $this->authorizeEvent($this->school($request), $event);

        return response()->json($recap->build($event));
    }

    public function export(Request $request, Event $event): StreamedResponse
    {
        $this->authorizeEvent($this->school($request), $event);

        return $this->results->csv($event);
    }

    private function school(Request $request): School
    {
        return $request->user()->managedSchool ?? abort(403, 'Akun sekolah belum terhubung ke data sekolah.');
    }

    /** Sekolah hanya boleh melihat event miliknya sendiri. */
    private function authorizeEvent(School $school, Event $event): void
    {
        abort_unless($event->school_id === $school->id, 404);
    }
}

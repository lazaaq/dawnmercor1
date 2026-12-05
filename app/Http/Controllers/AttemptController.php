<?php

namespace App\Http\Controllers;

use App\Models\Attempt;
use App\Models\AttemptSection;
use App\Services\AttemptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttemptController extends Controller
{
    public function __construct(protected AttemptService $attempts) {}

    /** Halaman utama pengerjaan: intro sesi berikutnya, atau soal jika sesi sedang berjalan. */
    public function play(Request $request, Attempt $attempt): Response|RedirectResponse
    {
        $this->authorizeAttempt($request, $attempt);

        if ($attempt->isFinished()) {
            return redirect()->route('attempts.result', $attempt);
        }

        $section = $attempt->currentSection();

        if (! $section) {
            return redirect()->route('attempts.result', $this->attempts->forceFinish($attempt));
        }

        if ($section->started_at && $section->isExpired()) {
            $attempt = $this->attempts->finishSection($section);

            return $attempt->isFinished()
                ? redirect()->route('attempts.result', $attempt)
                : redirect()->route('attempts.play', $attempt);
        }

        $attempt->load(['tryout', 'event', 'sections.tryoutSection.subject']);
        $section->load('tryoutSection.subject');
        $tryoutSection = $section->tryoutSection;

        $sectionsOverview = $attempt->sections->map(fn (AttemptSection $s) => [
            'id' => $s->id,
            'name' => $s->tryoutSection->subject->name,
            'duration_minutes' => $s->tryoutSection->duration_minutes,
            'status' => $s->finished_at ? 'done' : ($s->id === $section->id ? 'current' : 'pending'),
        ]);

        $base = [
            'attempt' => ['id' => $attempt->id, 'tryout_title' => $attempt->event?->name ?? $attempt->tryout->title],
            'section' => [
                'id' => $section->id,
                'name' => $tryoutSection->subject->name,
                'description' => $tryoutSection->subject->description,
                'duration_minutes' => $tryoutSection->duration_minutes,
                'questions_count' => $tryoutSection->questions()->count(),
                'index' => $section->sort,
                'total' => $attempt->sections->count(),
            ],
            'sections' => $sectionsOverview,
        ];

        if ($section->started_at === null) {
            return Inertia::render('Attempt/Intro', $base);
        }

        $answers = $section->answers()->get()->keyBy('question_id');

        $questions = $tryoutSection->questions()->with('options:id,question_id,body,sort')->get()
            ->map(fn ($q, $i) => [
                'id' => $q->id,
                'no' => $i + 1,
                'type' => $q->type,
                'stimulus' => $q->stimulus,
                'body' => $q->body,
                'options' => $q->options->map(fn ($o) => ['id' => $o->id, 'body' => $o->body])->values(),
                'selected' => $answers->get($q->id)?->option_ids ?? [],
                'flagged' => (bool) $answers->get($q->id)?->is_flagged,
            ]);

        return Inertia::render('Attempt/Test', [
            ...$base,
            'questions' => $questions,
            'secondsLeft' => $section->secondsLeft(),
        ]);
    }

    public function begin(Request $request, Attempt $attempt, AttemptSection $section): RedirectResponse
    {
        $this->authorizeSection($request, $attempt, $section);
        abort_if($section->finished_at !== null, 409);
        abort_unless($attempt->currentSection()?->id === $section->id, 409, 'Selesaikan sesi sebelumnya terlebih dahulu.');

        $this->attempts->beginSection($section);

        return redirect()->route('attempts.play', $attempt);
    }

    public function answer(Request $request, Attempt $attempt, AttemptSection $section): JsonResponse
    {
        $this->authorizeSection($request, $attempt, $section);

        $data = $request->validate([
            'question_id' => ['required', 'integer'],
            'option_ids' => ['present', 'array', 'max:10'],
            'option_ids.*' => ['integer'],
            'flagged' => ['boolean'],
        ]);

        $answer = $this->attempts->saveAnswer($section, $data['question_id'], $data['option_ids'], $data['flagged'] ?? false);

        return response()->json([
            'question_id' => $answer->question_id,
            'option_ids' => $answer->option_ids,
            'flagged' => $answer->is_flagged,
            'seconds_left' => $section->secondsLeft(),
        ]);
    }

    public function finish(Request $request, Attempt $attempt, AttemptSection $section): RedirectResponse
    {
        $this->authorizeSection($request, $attempt, $section);

        $attempt = $this->attempts->finishSection($section);

        return $attempt->isFinished()
            ? redirect()->route('attempts.result', $attempt)
            : redirect()->route('attempts.play', $attempt);
    }

    public function result(Request $request, Attempt $attempt): Response|RedirectResponse
    {
        $this->authorizeAttempt($request, $attempt);

        if (! $attempt->isFinished()) {
            return redirect()->route('attempts.play', $attempt);
        }

        $attempt->load(['tryout', 'event.school', 'sections.tryoutSection.subject']);

        return Inertia::render('Attempt/Result', [
            'attempt' => [
                'id' => $attempt->id,
                'score' => $attempt->score,
                'started_at' => $attempt->started_at->toIso8601String(),
                'finished_at' => $attempt->finished_at->toIso8601String(),
                'duration_seconds' => (int) $attempt->started_at->diffInSeconds($attempt->finished_at),
            ],
            'tryout' => ['title' => $attempt->event?->name ?? $attempt->tryout->title],
            'participant' => $request->attributes->get('participant')->only(['name', 'number']),
            'sections' => $attempt->sections->map(fn (AttemptSection $s) => [
                'id' => $s->id,
                'name' => $s->tryoutSection->subject->name,
                'is_mandatory' => $s->tryoutSection->subject->is_mandatory,
                'score' => $s->score,
                'correct' => $s->correct,
                'wrong' => $s->wrong,
                'blank' => $s->blank,
            ]),
        ]);
    }

    public function review(Request $request, Attempt $attempt, AttemptSection $section): Response
    {
        $this->authorizeSection($request, $attempt, $section);
        abort_unless($attempt->isFinished(), 403);

        $section->load('tryoutSection.subject');
        $answers = $section->answers()->get()->keyBy('question_id');

        $questions = $section->tryoutSection->questions()->with('options')->get()
            ->map(fn ($q, $i) => [
                'id' => $q->id,
                'no' => $i + 1,
                'type' => $q->type,
                'stimulus' => $q->stimulus,
                'body' => $q->body,
                'explanation' => $q->explanation,
                'options' => $q->options->map(fn ($o) => [
                    'id' => $o->id,
                    'body' => $o->body,
                    'is_correct' => $o->is_correct,
                ])->values(),
                'selected' => $answers->get($q->id)?->option_ids ?? [],
                'is_correct' => $answers->get($q->id)?->is_correct,
            ]);

        return Inertia::render('Attempt/Review', [
            'attempt' => ['id' => $attempt->id],
            'tryout' => ['title' => $attempt->event?->name ?? $attempt->tryout->title],
            'section' => [
                'id' => $section->id,
                'name' => $section->tryoutSection->subject->name,
                'score' => $section->score,
            ],
            'sections' => $attempt->sections()->with('tryoutSection.subject')->get()
                ->map(fn ($s) => ['id' => $s->id, 'name' => $s->tryoutSection->subject->name]),
            'questions' => $questions,
        ]);
    }

    protected function authorizeAttempt(Request $request, Attempt $attempt): void
    {
        // Attempt hanya bisa dibuka dari sesi peserta pemiliknya (lihat EnsureParticipant).
        abort_unless($attempt->participant_id === $request->attributes->get('participant')->id, 403);
    }

    protected function authorizeSection(Request $request, Attempt $attempt, AttemptSection $section): void
    {
        $this->authorizeAttempt($request, $attempt);
        abort_unless($section->attempt_id === $attempt->id, 404);
    }
}

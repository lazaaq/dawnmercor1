<?php

namespace App\Services;

use App\Models\Attempt;
use App\Models\AttemptAnswer;
use App\Models\AttemptSection;
use App\Models\Participant;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AttemptService
{
    /**
     * Mulai attempt peserta setelah token benar: semua mapel wajib + mapel pilihan yang dipilih.
     * Satu nomor peserta hanya punya satu attempt (unik di DB); permintaan ganda mengembalikan attempt yang sama.
     *
     * @param  array<int>  $electiveSubjectIds
     *
     * @throws ValidationException
     */
    public function start(Participant $participant, array $electiveSubjectIds): Attempt
    {
        $event = $participant->event;

        $message = match ($event->status()) {
            'upcoming' => 'Event belum dimulai. Dibuka '.$event->starts_at->timezone('Asia/Jakarta')->translatedFormat('j M Y H:i').' WIB.',
            'ended' => 'Event sudah berakhir.',
            'inactive' => 'Event sedang dinonaktifkan oleh penyelenggara.',
            default => null,
        };
        if ($message) {
            throw ValidationException::withMessages(['code' => $message]);
        }

        $tryout = $event->tryout;
        $tryout->loadMissing('sections.subject');

        $mandatory = $tryout->sections->filter(fn ($s) => $s->subject->is_mandatory);
        $electives = $tryout->sections->filter(fn ($s) => ! $s->subject->is_mandatory);

        $chosen = $electives->whereIn('subject_id', $electiveSubjectIds);
        $required = min($tryout->elective_count, $electives->count());

        if ($chosen->count() !== $required) {
            throw ValidationException::withMessages([
                'electives' => "Pilih tepat {$required} mata pelajaran pilihan.",
            ]);
        }

        return DB::transaction(function () use ($participant, $event, $tryout, $mandatory, $chosen) {
            // Kunci baris peserta agar klik ganda / dua perangkat tidak membuat dua attempt.
            Participant::whereKey($participant->id)->lockForUpdate()->first();

            if ($existing = Attempt::where('participant_id', $participant->id)->first()) {
                return $existing;
            }

            $attempt = Attempt::create([
                'participant_id' => $participant->id,
                'tryout_id' => $tryout->id,
                'event_id' => $event->id,
                'status' => Attempt::IN_PROGRESS,
                'started_at' => now(),
            ]);

            $mandatory->concat($chosen)->values()->each(function ($section, $i) use ($attempt) {
                $attempt->sections()->create([
                    'tryout_section_id' => $section->id,
                    'sort' => $i + 1,
                ]);
            });

            return $attempt;
        });
    }

    /** Mulai timer sesi (idempotent). */
    public function beginSection(AttemptSection $section): AttemptSection
    {
        if ($section->started_at === null) {
            $minutes = $section->tryoutSection->duration_minutes;
            $section->update([
                'started_at' => now(),
                'deadline_at' => now()->addMinutes($minutes),
            ]);
        }

        return $section;
    }

    /**
     * Simpan jawaban satu soal (autosave).
     *
     * @param  array<int>  $optionIds
     */
    public function saveAnswer(AttemptSection $section, int $questionId, array $optionIds, bool $flagged): AttemptAnswer
    {
        if ($section->finished_at !== null || $section->started_at === null || $section->isExpired()) {
            throw ValidationException::withMessages(['session' => 'Sesi sudah berakhir.']);
        }

        $question = $section->tryoutSection->questions()->with('options')->findOrFail($questionId);
        $validIds = $question->options->pluck('id')->all();
        $optionIds = array_values(array_unique(array_intersect(array_map('intval', $optionIds), $validIds)));

        if ($question->type === 'single' && count($optionIds) > 1) {
            $optionIds = [end($optionIds)];
        }

        return AttemptAnswer::updateOrCreate(
            ['attempt_section_id' => $section->id, 'question_id' => $question->id],
            ['option_ids' => $optionIds, 'is_flagged' => $flagged],
        );
    }

    /** Nilai satu sesi lalu tutup. Jika semua sesi selesai, tutup attempt. */
    public function finishSection(AttemptSection $section): Attempt
    {
        return DB::transaction(function () use ($section) {
            $section = AttemptSection::whereKey($section->id)->lockForUpdate()->first();
            $attempt = $section->attempt;

            if ($section->finished_at === null) {
                $this->scoreSection($section);
            }

            if ($attempt->sections()->whereNull('finished_at')->doesntExist()) {
                $this->finishAttempt($attempt);
            }

            return $attempt->refresh();
        });
    }

    /** Tutup semua sesi yang tersisa (dipakai saat waktu habis / attempt ditinggal). */
    public function forceFinish(Attempt $attempt): Attempt
    {
        foreach ($attempt->sections()->whereNull('finished_at')->get() as $section) {
            $this->finishSection($section);
        }

        return $attempt->refresh();
    }

    protected function scoreSection(AttemptSection $section): void
    {
        $questions = $section->tryoutSection->questions()->with('options')->get();
        $answers = $section->answers()->get()->keyBy('question_id');

        $correct = $wrong = $blank = 0;

        foreach ($questions as $question) {
            $answer = $answers->get($question->id);
            $selected = $answer?->option_ids ?? [];

            if ($selected === []) {
                $blank++;
                $answer?->update(['is_correct' => null]);

                continue;
            }

            $isCorrect = $question->isCorrect($selected);
            $isCorrect ? $correct++ : $wrong++;
            $answer->update(['is_correct' => $isCorrect]);
        }

        $total = max($questions->count(), 1);

        $section->update([
            'correct' => $correct,
            'wrong' => $wrong,
            'blank' => $blank,
            'score' => round($correct / $total * 100, 2),
            'started_at' => $section->started_at ?? now(),
            'finished_at' => now(),
        ]);
    }

    protected function finishAttempt(Attempt $attempt): void
    {
        $attempt->update([
            'status' => Attempt::FINISHED,
            'score' => round((float) $attempt->sections()->avg('score'), 2),
            'finished_at' => now(),
        ]);
    }
}

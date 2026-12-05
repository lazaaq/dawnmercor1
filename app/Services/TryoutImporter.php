<?php

namespace App\Services;

use App\Models\Subject;
use App\Models\Tryout;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use InvalidArgumentException;

/**
 * Impor paket tryout dari array (biasanya hasil decode file JSON).
 *
 * Format:
 * {
 *   "tryout": {"slug": "...", "title": "...", "description": "...", "elective_count": 2, "is_published": true},
 *   ("is_published" = paket siap dipakai event; jadwal diatur di event)
 *   "sections": [
 *     {"subject": "matematika", "duration_minutes": 30, "questions": [
 *        {"type": "single|complex", "stimulus": "...", "body": "...", "explanation": "...",
 *         "options": [{"body": "...", "correct": true}]}
 *     ]}
 *   ]
 * }
 */
class TryoutImporter
{
    /**
     * @param  bool  $replace  Izinkan menimpa paket yang sudah punya peserta (hasil peserta ikut terhapus).
     */
    public function import(array $data, bool $replace = false): Tryout
    {
        $this->validate($data);
        $meta = $data['tryout'];

        $existing = Tryout::where('slug', $meta['slug'])->first();
        if ($existing && ! $replace && $existing->attempts()->exists()) {
            throw new InvalidArgumentException("Tryout '{$meta['slug']}' sudah dikerjakan peserta. Gunakan --replace untuk menimpa (hasil peserta akan terhapus).");
        }

        return DB::transaction(function () use ($meta, $data) {
            $tryout = Tryout::updateOrCreate(
                ['slug' => $meta['slug']],
                [
                    'title' => $meta['title'],
                    'description' => $meta['description'] ?? null,
                    'elective_count' => $meta['elective_count'] ?? 2,
                    'is_published' => $meta['is_published'] ?? false,
                ],
            );

            // Impor ulang = ganti seluruh isi soal paket ini. Hasil peserta lama tidak lagi
            // cocok dengan soal baru, jadi ikut dihapus (hanya terjadi dengan $replace).
            $tryout->attempts()->delete();
            $tryout->sections()->delete();
            Cache::forget("tryout:{$tryout->id}:ranking");

            foreach ($data['sections'] ?? [] as $i => $sectionData) {
                $subject = Subject::where('code', $sectionData['subject'])->first()
                    ?? throw new InvalidArgumentException("Mapel '{$sectionData['subject']}' tidak dikenal.");

                $section = $tryout->sections()->create([
                    'subject_id' => $subject->id,
                    'duration_minutes' => $sectionData['duration_minutes'],
                    'sort' => $i + 1,
                ]);

                foreach ($sectionData['questions'] ?? [] as $q => $questionData) {
                    $options = $questionData['options'] ?? [];
                    $correctCount = collect($options)->where('correct', true)->count();

                    if ($correctCount < 1) {
                        throw new InvalidArgumentException('Soal #'.($q + 1)." {$subject->name} tidak punya jawaban benar.");
                    }
                    if (($questionData['type'] ?? null) === 'single' && $correctCount !== 1) {
                        throw new InvalidArgumentException('Soal #'.($q + 1)." {$subject->name} bertipe single tetapi punya {$correctCount} jawaban benar.");
                    }

                    $question = $section->questions()->create([
                        'type' => $questionData['type'] ?? ($correctCount > 1 ? 'complex' : 'single'),
                        'stimulus' => $questionData['stimulus'] ?? null,
                        'body' => $questionData['body'],
                        'explanation' => $questionData['explanation'] ?? null,
                        'sort' => $q + 1,
                    ]);

                    foreach ($options as $o => $option) {
                        $question->options()->create([
                            'body' => $option['body'],
                            'is_correct' => (bool) ($option['correct'] ?? false),
                            'sort' => $o + 1,
                        ]);
                    }
                }
            }

            return $tryout;
        });
    }

    /** Validasi bentuk data sebelum menyentuh database. */
    protected function validate(array $data): void
    {
        $validator = Validator::make($data, [
            'tryout' => ['required', 'array'],
            'tryout.slug' => ['required', 'alpha_dash', 'max:120'],
            'tryout.title' => ['required', 'string', 'max:200'],
            'tryout.description' => ['nullable', 'string', 'max:2000'],
            'tryout.elective_count' => ['nullable', 'integer', 'min:0', 'max:6'],
            'tryout.is_published' => ['nullable', 'boolean'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.subject' => ['required', 'string', 'distinct'],
            'sections.*.duration_minutes' => ['required', 'integer', 'min:1', 'max:600'],
            'sections.*.questions' => ['required', 'array', 'min:1'],
            'sections.*.questions.*.type' => ['nullable', 'in:single,complex'],
            'sections.*.questions.*.stimulus' => ['nullable', 'string'],
            'sections.*.questions.*.body' => ['required', 'string'],
            'sections.*.questions.*.explanation' => ['nullable', 'string'],
            'sections.*.questions.*.options' => ['required', 'array', 'min:2', 'max:8'],
            'sections.*.questions.*.options.*.body' => ['required', 'string'],
            'sections.*.questions.*.options.*.correct' => ['nullable', 'boolean'],
        ]);

        if ($validator->fails()) {
            $key = $validator->errors()->keys()[0];
            throw new InvalidArgumentException("Format tidak valid pada \"{$key}\": ".$validator->errors()->first());
        }
    }

    /** Kebalikan dari import(): paket tryout sebagai array siap di-encode ke JSON. */
    public function export(Tryout $tryout): array
    {
        $tryout->load('sections.subject', 'sections.questions.options');

        return [
            'tryout' => [
                'slug' => $tryout->slug,
                'title' => $tryout->title,
                'description' => $tryout->description,
                'elective_count' => $tryout->elective_count,
                'is_published' => $tryout->is_published,
            ],
            'sections' => $tryout->sections->map(fn ($section) => [
                'subject' => $section->subject->code,
                'duration_minutes' => $section->duration_minutes,
                'questions' => $section->questions->map(fn ($q) => [
                    'type' => $q->type,
                    'stimulus' => $q->stimulus,
                    'body' => $q->body,
                    'explanation' => $q->explanation,
                    'options' => $q->options->map(fn ($o) => array_filter([
                        'body' => $o->body,
                        'correct' => $o->is_correct ?: null,
                    ], fn ($v) => $v !== null))->all(),
                ])->all(),
            ])->all(),
        ];
    }
}

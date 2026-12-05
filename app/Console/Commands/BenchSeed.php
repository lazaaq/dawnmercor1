<?php

namespace App\Console\Commands;

use App\Models\Event;
use App\Models\Participant;
use App\Models\School;
use App\Models\Tryout;
use App\Models\User;
use App\Services\TryoutImporter;
use Database\Seeders\SubjectSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Data benchmark rekap nilai: satu event besar dengan ribuan peserta, sesi, dan jawaban.
 * Deterministik (seed acak tetap) kecuali nomor peserta, jadi hasil benchmark bisa diulang.
 * Event lama dengan slug yang sama dihapus dulu (beserta peserta & jawabannya).
 */
class BenchSeed extends Command
{
    protected $signature = 'bench:seed
        {--participants=2000 : Jumlah peserta yang sudah mengerjakan}
        {--in-progress=10 : Persen peserta yang masih mengerjakan}
        {--slug=bench-recap : Slug event benchmark}
        {--seed=42 : Seed acak}';

    protected $description = 'Isi database dengan event besar untuk benchmark endpoint rekap nilai';

    private const PACKAGE = 'data/paket/tka-sma-2026-paket-a.json';

    public function handle(TryoutImporter $importer): int
    {
        if (app()->isProduction()) {
            $this->error('Jangan jalankan di production.');

            return self::FAILURE;
        }

        $n = max(1, (int) $this->option('participants'));
        $inProgressPct = min(100, max(0, (int) $this->option('in-progress')));
        $slug = (string) $this->option('slug');
        mt_srand((int) $this->option('seed'));
        DB::disableQueryLog();

        $this->callSilent('db:seed', ['--class' => SubjectSeeder::class, '--force' => true]);

        $tryout = $this->tryout($importer);
        $tryout->load('sections.subject', 'sections.questions.options');

        $school = School::firstOrCreate(['npsn' => '99999999'], ['name' => 'ZZ BENCHMARK (hapus)', 'city' => 'benchmark']);
        $this->users($school);

        Event::where('slug', $slug)->get()->each->delete();
        $base = Carbon::parse('2026-01-10 07:00:00', 'UTC');
        $event = $school->events()->create([
            'slug' => $slug,
            'name' => 'Benchmark Rekap Nilai',
            'tryout_id' => $tryout->id,
            'code' => Event::generateCode(),
            'quota' => $n,
            'proctor_quota' => 0,
            'starts_at' => $base->copy()->subDay(),
            'ends_at' => Carbon::parse('2037-12-31 23:59:59', 'UTC'), // tetap "open" agar sesi berjalan bisa menerima jawaban
            'is_active' => true,
        ]);
        Participant::issue($event, $n);

        $mandatory = $tryout->sections->filter(fn ($s) => $s->subject->is_mandatory)->values();
        $electives = $tryout->sections->reject(fn ($s) => $s->subject->is_mandatory)->values();
        $pick = min($tryout->elective_count, $electives->count());

        // Ringkas katalog soal agar pembuatan jawaban tidak menyentuh Eloquent di loop.
        $catalog = [];
        foreach ($tryout->sections as $section) {
            $catalog[$section->id] = $section->questions->map(fn ($q) => [
                'id' => $q->id,
                'type' => $q->type,
                'correct' => $q->options->where('is_correct', true)->pluck('id')->sort()->values()->all(),
                'wrong' => $q->options->where('is_correct', false)->pluck('id')->values()->all(),
            ])->all();
        }

        $participants = $event->participants()->orderBy('id')->pluck('id')->all();
        $bar = $this->output->createProgressBar(count($participants));
        $now = now();

        foreach (array_chunk($participants, 200) as $chunkIndex => $chunk) {
            DB::transaction(function () use ($chunk, $chunkIndex, $event, $tryout, $mandatory, $electives, $pick, $catalog, $inProgressPct, $base, $now) {
                $plans = [];
                $attemptRows = [];

                foreach ($chunk as $i => $participantId) {
                    $index = $chunkIndex * 200 + $i + 1;
                    $chosen = $electives->shuffle(mt_rand())->take($pick);
                    $sections = $mandatory->concat($chosen)->values();
                    $finished = mt_rand(1, 100) > $inProgressPct;
                    $ability = mt_rand(25, 95) / 100;
                    $started = $base->copy()->addSeconds(mt_rand(0, 3600));

                    DB::table('participants')->where('id', $participantId)->update([
                        'number' => sprintf('BEN-%05d', $index), // deterministik agar snapshot JSON stabil
                        'name' => sprintf('Peserta Benchmark %05d', $index),
                        'entered_at' => $started,
                        'last_entered_at' => $started,
                    ]);

                    $plans[$participantId] = compact('sections', 'finished', 'ability', 'started');
                    $attemptRows[] = [
                        'participant_id' => $participantId,
                        'tryout_id' => $tryout->id,
                        'event_id' => $event->id,
                        'status' => 'in_progress',
                        'started_at' => $started,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }

                DB::table('attempts')->insert($attemptRows);
                $attemptIds = DB::table('attempts')->whereIn('participant_id', $chunk)->pluck('id', 'participant_id');

                $sectionRows = [];
                foreach ($plans as $participantId => $plan) {
                    $clock = $plan['started']->copy();
                    foreach ($plan['sections'] as $sort => $section) {
                        // Peserta yang belum selesai: sesi pertama berjalan, sisanya belum dibuka.
                        $isLive = ! $plan['finished'] && $sort === 0;
                        $isDone = $plan['finished'];
                        $begin = ($isDone || $isLive) ? $clock->copy() : null;
                        $end = $isDone ? $clock->copy()->addSeconds(mt_rand(20, $section->duration_minutes * 60)) : null;

                        $sectionRows[] = [
                            'attempt_id' => $attemptIds[$participantId],
                            'tryout_section_id' => $section->id,
                            'sort' => $sort + 1,
                            'started_at' => $begin,
                            'deadline_at' => $isLive ? Carbon::parse('2037-12-31 23:59:59', 'UTC') : $begin?->copy()->addMinutes($section->duration_minutes),
                            'finished_at' => $end,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                        if ($end) {
                            $clock = $end->copy()->addSeconds(mt_rand(5, 120));
                        }
                    }
                }
                DB::table('attempt_sections')->insert($sectionRows);

                $sections = DB::table('attempt_sections')
                    ->whereIn('attempt_id', $attemptIds->values())
                    ->get(['id', 'attempt_id', 'tryout_section_id', 'started_at', 'finished_at']);

                $answerRows = [];
                $sectionScores = [];
                $byAttempt = $attemptIds->flip();
                foreach ($sections as $s) {
                    if ($s->started_at === null) {
                        continue;
                    }
                    $plan = $plans[$byAttempt[$s->attempt_id]];
                    $done = $s->finished_at !== null;
                    $questions = $catalog[$s->tryout_section_id];
                    // Sesi berjalan: baru sebagian soal dijawab.
                    $limit = $done ? count($questions) : mt_rand(0, intdiv(count($questions), 2));
                    $correct = $wrong = 0;

                    foreach (array_slice($questions, 0, $limit) as $q) {
                        if (mt_rand(1, 100) <= 8) {
                            continue; // dilewati (kosong)
                        }
                        $right = mt_rand(1, 1000) <= $plan['ability'] * 1000;
                        $options = $right ? $q['correct'] : [$q['wrong'][array_rand($q['wrong'])]];
                        if (! $right && $q['type'] === 'complex' && mt_rand(0, 1)) {
                            $options = array_values(array_unique([...$q['correct'], ...$options]));
                        }
                        sort($options);
                        $right ? $correct++ : $wrong++;

                        $answerRows[] = [
                            'attempt_section_id' => $s->id,
                            'question_id' => $q['id'],
                            'option_ids' => json_encode($options),
                            'is_flagged' => mt_rand(1, 100) <= 3,
                            'is_correct' => $done ? $right : null,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }

                    if ($done) {
                        $total = max(count($questions), 1);
                        $sectionScores[$s->id] = [
                            'attempt_id' => $s->attempt_id,
                            'correct' => $correct,
                            'wrong' => $wrong,
                            'blank' => count($questions) - $correct - $wrong,
                            'score' => round($correct / $total * 100, 2),
                            'finished_at' => $s->finished_at,
                        ];
                    }
                }

                foreach (array_chunk($answerRows, 1000) as $rows) {
                    DB::table('attempt_answers')->insert($rows);
                }

                $attemptScores = [];
                foreach ($sectionScores as $id => $score) {
                    DB::table('attempt_sections')->where('id', $id)
                        ->update(collect($score)->only(['correct', 'wrong', 'blank', 'score'])->all());
                    $attemptScores[$score['attempt_id']][] = $score;
                }

                foreach ($attemptScores as $attemptId => $scores) {
                    DB::table('attempts')->where('id', $attemptId)->update([
                        'status' => 'finished',
                        'score' => round(array_sum(array_column($scores, 'score')) / count($scores), 2),
                        'finished_at' => max(array_column($scores, 'finished_at')),
                    ]);
                }
            });

            $bar->advance(count($chunk));
        }

        $bar->finish();
        $this->newLine(2);

        $this->table(['Tabel', 'Baris (event ini)'], [
            ['participants', $event->participants()->count()],
            ['attempts', $event->attempts()->count()],
            ['attempt_sections', DB::table('attempt_sections')->join('attempts', 'attempts.id', '=', 'attempt_sections.attempt_id')->where('attempts.event_id', $event->id)->count()],
            ['attempt_answers', DB::table('attempt_answers')->join('attempt_sections', 'attempt_sections.id', '=', 'attempt_answers.attempt_section_id')->join('attempts', 'attempts.id', '=', 'attempt_sections.attempt_id')->where('attempts.event_id', $event->id)->count()],
        ]);
        $this->info("Event: {$event->slug}  (GET /admin/event/{$event->slug}/rekap, login bench-admin@tka.test / password)");

        return self::SUCCESS;
    }

    private function tryout(TryoutImporter $importer): Tryout
    {
        $data = json_decode(file_get_contents(database_path(self::PACKAGE)), true, flags: JSON_THROW_ON_ERROR);
        $tryout = Tryout::where('slug', $data['tryout']['slug'])->first();

        if (! $tryout) {
            $data['tryout']['is_published'] = true;
            $tryout = $importer->import($data);
        }

        return $tryout;
    }

    private function users(School $school): void
    {
        User::updateOrCreate(['email' => 'bench-admin@tka.test'], [
            'name' => 'Benchmark Superadmin',
            'password' => 'password',
            'email_verified_at' => now(),
        ])->forceFill(['role' => User::ROLE_SUPERADMIN])->save();

        User::updateOrCreate(['email' => 'bench-sekolah@tka.test'], [
            'name' => 'Benchmark Operator Sekolah',
            'password' => 'password',
            'school' => $school->name,
            'email_verified_at' => now(),
        ])->forceFill(['role' => User::ROLE_SCHOOL, 'school_id' => $school->id])->save();
    }
}

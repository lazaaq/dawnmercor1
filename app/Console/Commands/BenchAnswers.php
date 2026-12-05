<?php

namespace App\Console\Commands;

use App\Models\AttemptAnswer;
use App\Models\AttemptSection;
use App\Models\Event;
use App\Services\AttemptService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Benchmark penyimpanan jawaban (autosave) lewat AttemptService::saveAnswer — jalur yang sama
 * dengan PUT /ujian/{attempt}/sesi/{section}/jawaban. Dipakai untuk memastikan indeks/optimasi
 * rekap nilai tidak memperlambat penulisan jawaban.
 *
 * Memakai sesi yang masih berjalan di event benchmark. Jawaban yang dibuat benchmark dihapus lagi
 * di akhir, jawaban yang sudah ada dikembalikan, sehingga snapshot rekap tidak berubah.
 */
class BenchAnswers extends Command
{
    protected $signature = 'bench:answers
        {--event=bench-recap : Slug event}
        {--count=500 : Jumlah penyimpanan jawaban yang diukur}
        {--label= : Label hasil, mis. before / after}
        {--seed=7 : Seed acak}';

    protected $description = 'Ukur kecepatan simpan jawaban (insert + update) di event benchmark';

    public function handle(AttemptService $service): int
    {
        mt_srand((int) $this->option('seed'));
        $event = Event::where('slug', $this->option('event'))->first();
        if (! $event) {
            $this->error("Event '{$this->option('event')}' tidak ada. Jalankan dulu: php artisan bench:seed");

            return self::FAILURE;
        }

        $sections = AttemptSection::query()
            ->whereHas('attempt', fn ($q) => $q->where('event_id', $event->id))
            ->whereNotNull('started_at')->whereNull('finished_at')
            ->with('tryoutSection.questions.options')
            ->get();
        if ($sections->isEmpty()) {
            $this->error('Tidak ada sesi yang sedang berjalan. Seed ulang dengan --in-progress > 0.');

            return self::FAILURE;
        }

        // Simpan keadaan awal agar bisa dikembalikan.
        $original = AttemptAnswer::whereIn('attempt_section_id', $sections->pluck('id'))->get()
            ->keyBy(fn ($a) => $a->attempt_section_id.':'.$a->question_id);

        $queries = 0;
        DB::listen(function () use (&$queries) {
            $queries++;
        });

        $timings = ['insert' => [], 'update' => []];
        $queryCounts = ['insert' => [], 'update' => []];
        $count = max(1, (int) $this->option('count'));

        for ($i = 0; $i < $count; $i++) {
            $section = $sections->random();
            $question = $section->tryoutSection->questions->random();
            $options = $question->options->pluck('id')->all();
            $pick = [$options[array_rand($options)]];
            $kind = AttemptAnswer::where('attempt_section_id', $section->id)->where('question_id', $question->id)->exists() ? 'update' : 'insert';

            // Model segar per permintaan, sama seperti route model binding di HTTP.
            $fresh = AttemptSection::find($section->id);
            $queries = 0;
            $start = hrtime(true);
            $service->saveAnswer($fresh, $question->id, $pick, (bool) mt_rand(0, 1));
            $timings[$kind][] = (hrtime(true) - $start) / 1e6;
            $queryCounts[$kind][] = $queries;
        }

        $this->restore($sections->pluck('id')->all(), $original);

        $rows = [];
        $result = ['label' => $this->option('label'), 'measured_at' => now()->toIso8601String(), 'count' => $count];
        foreach ($timings as $kind => $values) {
            if ($values === []) {
                continue;
            }
            sort($values);
            $stats = [
                'n' => count($values),
                'avg_ms' => round(array_sum($values) / count($values), 2),
                'p50_ms' => round($values[intdiv(count($values), 2)], 2),
                'p95_ms' => round($values[(int) floor(count($values) * 0.95)] ?? end($values), 2),
                'max_ms' => round(end($values), 2),
                'queries' => max($queryCounts[$kind]),
            ];
            $result[$kind] = $stats;
            $rows[] = [$kind, ...array_values($stats)];
        }

        $this->table(['Jenis', 'n', 'Rata-rata (ms)', 'p50 (ms)', 'p95 (ms)', 'Maks (ms)', 'Query/simpan'], $rows);

        $dir = base_path('benchmarks/results');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $name = 'answers-'.($this->option('label') ?: 'run').'-'.now()->format('Ymd-His').'.json';
        file_put_contents("{$dir}/{$name}", json_encode($result, JSON_PRETTY_PRINT)."\n");
        $this->line("Hasil disimpan: benchmarks/results/{$name}");

        return self::SUCCESS;
    }

    private function restore(array $sectionIds, $original): void
    {
        DB::transaction(function () use ($sectionIds, $original) {
            AttemptAnswer::whereIn('attempt_section_id', $sectionIds)->delete();
            foreach ($original->chunk(1000) as $chunk) {
                AttemptAnswer::insert($chunk->map(fn ($a) => [
                    ...$a->getAttributes(),
                ])->values()->all());
            }
        });
    }
}

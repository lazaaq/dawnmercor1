<?php

namespace App\Console\Commands;

use App\Models\Event;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Benchmark endpoint rekap nilai: waktu respons, memori puncak, jumlah query, dan kecocokan JSON.
 *
 * Permintaan dijalankan lewat HTTP kernel Laravel (middleware, auth, controller, serialisasi JSON)
 * di dalam proses ini, sehingga query dan memori bisa diukur langsung.
 * Respons pertama disimpan sebagai snapshot; run berikutnya dibandingkan byte-per-byte dengan snapshot.
 */
class BenchRecap extends Command
{
    protected $signature = 'bench:recap
        {--event=bench-recap : Slug event}
        {--runs=5 : Jumlah pengukuran}
        {--warmup=1 : Run pemanasan (tidak dihitung)}
        {--label= : Label hasil, mis. before / after}
        {--as=admin : admin (superadmin) atau school (operator sekolah)}
        {--save-snapshot : Timpa snapshot respons dengan respons sekarang}
        {--memory-limit=-1 : memory_limit PHP selama benchmark (-1 = tanpa batas agar baseline tidak crash)}';

    protected $description = 'Ukur waktu, memori puncak, dan jumlah query endpoint rekap nilai';

    /** Target goal optimasi. */
    public const TARGET_MS = 2000;

    public const TARGET_MB = 128;

    public const TARGET_QUERIES = 10;

    public function handle(Kernel $kernel): int
    {
        ini_set('memory_limit', (string) $this->option('memory-limit'));

        $event = Event::where('slug', $this->option('event'))->first();
        if (! $event) {
            $this->error("Event '{$this->option('event')}' tidak ada. Jalankan dulu: php artisan bench:seed");

            return self::FAILURE;
        }

        $asSchool = $this->option('as') === 'school';
        $user = $asSchool
            ? User::where('role', User::ROLE_SCHOOL)->where('school_id', $event->school_id)->firstOrFail()
            : User::where('role', User::ROLE_SUPERADMIN)->orderBy('id')->firstOrFail();
        $uri = $asSchool ? route('school.events.recap', $event, false) : route('admin.events.recap', $event, false);

        $queries = 0;
        $queryMs = 0.0;
        DB::listen(function ($q) use (&$queries, &$queryMs) {
            $queries++;
            $queryMs += $q->time;
        });

        $runs = [];
        $body = null;
        $total = (int) $this->option('warmup') + max(1, (int) $this->option('runs'));

        for ($i = 0; $i < $total; $i++) {
            Auth::guard('web')->setUser($user);
            gc_collect_cycles();
            $before = memory_get_usage();
            memory_reset_peak_usage();
            $queries = 0;
            $queryMs = 0.0;

            $start = hrtime(true);
            $request = Request::create($uri, 'GET', server: ['HTTP_ACCEPT' => 'application/json']);
            $response = $kernel->handle($request);
            $content = $response->getContent();
            $ms = (hrtime(true) - $start) / 1e6;
            $peak = memory_get_peak_usage();
            $kernel->terminate($request, $response);

            if ($response->getStatusCode() !== 200) {
                $this->error("HTTP {$response->getStatusCode()} dari {$uri}");
                $this->line(substr($content, 0, 500));

                return self::FAILURE;
            }

            if ($i >= (int) $this->option('warmup')) {
                $runs[] = [
                    'ms' => round($ms, 1),
                    'peak_mb' => round($peak / 1048576, 1),
                    'delta_mb' => round(($peak - $before) / 1048576, 1),
                    'queries' => $queries,
                    'query_ms' => round($queryMs, 1),
                ];
            }
            $body = $content;
            unset($response, $content, $request);
        }

        $result = $this->summarize($event, $uri, $runs, $body);
        $this->report($result, $runs);

        return $result['pass']['all'] ? self::SUCCESS : 2;
    }

    private function summarize(Event $event, string $uri, array $runs, string $body): array
    {
        $col = fn ($k) => array_column($runs, $k);
        $median = function (array $v) {
            sort($v);
            $n = count($v);

            return $n % 2 ? $v[intdiv($n, 2)] : ($v[$n / 2 - 1] + $v[$n / 2]) / 2;
        };

        $snapshotPath = storage_path("app/bench/recap-{$event->slug}.json");
        if (! is_dir(dirname($snapshotPath))) {
            mkdir(dirname($snapshotPath), 0775, true);
        }
        $hash = hash('sha256', $body);
        if ($this->option('save-snapshot') || ! file_exists($snapshotPath)) {
            file_put_contents($snapshotPath, $body);
            $snapshot = 'saved';
        } else {
            $snapshot = hash_file('sha256', $snapshotPath) === $hash ? 'identical' : 'DIFFERENT';
        }

        $data = json_decode($body, true);
        $stats = [
            'ms_median' => round($median($col('ms')), 1),
            'ms_max' => max($col('ms')),
            'peak_mb_max' => max($col('peak_mb')),
            'queries' => max($col('queries')),
        ];

        return [
            'label' => $this->option('label'),
            'measured_at' => now()->toIso8601String(),
            'endpoint' => "GET {$uri}",
            'env' => [
                'php' => PHP_VERSION,
                'db' => DB::connection()->getDriverName().' '.DB::connection()->getPdo()->getAttribute(\PDO::ATTR_SERVER_VERSION),
                'opcache' => function_exists('opcache_get_status') && (opcache_get_status(false)['opcache_enabled'] ?? false),
                'app_debug' => (bool) config('app.debug'),
            ],
            'dataset' => [
                'participants' => $data['summary']['participants'] ?? null,
                'finished' => $data['summary']['finished'] ?? null,
                'attempt_answers' => DB::table('attempt_answers')
                    ->join('attempt_sections', 'attempt_sections.id', '=', 'attempt_answers.attempt_section_id')
                    ->join('attempts', 'attempts.id', '=', 'attempt_sections.attempt_id')
                    ->where('attempts.event_id', $event->id)->count(),
            ],
            'response' => ['bytes' => strlen($body), 'sha256' => $hash, 'snapshot' => $snapshot],
            'stats' => $stats,
            'targets' => ['ms' => self::TARGET_MS, 'peak_mb' => self::TARGET_MB, 'queries' => self::TARGET_QUERIES],
            'pass' => [
                'time' => $stats['ms_max'] < self::TARGET_MS,
                'memory' => $stats['peak_mb_max'] < self::TARGET_MB,
                'queries' => $stats['queries'] <= self::TARGET_QUERIES,
                'json' => $snapshot !== 'DIFFERENT',
                'all' => $stats['ms_max'] < self::TARGET_MS && $stats['peak_mb_max'] < self::TARGET_MB
                    && $stats['queries'] <= self::TARGET_QUERIES && $snapshot !== 'DIFFERENT',
            ],
            'runs' => $runs,
        ];
    }

    private function report(array $r, array $runs): void
    {
        $this->line("<info>{$r['endpoint']}</info>  ({$r['dataset']['participants']} peserta, {$r['dataset']['attempt_answers']} jawaban, respons ".number_format($r['response']['bytes'] / 1024, 0).' KB)');
        $this->table(['Run', 'Waktu (ms)', 'Memori puncak (MB)', 'Δ memori (MB)', 'Query', 'Waktu query (ms)'],
            array_map(fn ($run, $i) => [$i + 1, $run['ms'], $run['peak_mb'], $run['delta_mb'], $run['queries'], $run['query_ms']], $runs, array_keys($runs)));

        $mark = fn ($ok) => $ok ? '<info>PASS</info>' : '<error>FAIL</error>';
        $this->table(['Metrik', 'Hasil', 'Target', 'Status'], [
            ['Waktu respons (maks)', $r['stats']['ms_max'].' ms (median '.$r['stats']['ms_median'].')', '< '.self::TARGET_MS.' ms', $mark($r['pass']['time'])],
            ['Memori puncak (maks)', $r['stats']['peak_mb_max'].' MB', '< '.self::TARGET_MB.' MB', $mark($r['pass']['memory'])],
            ['Jumlah query', $r['stats']['queries'], '≤ '.self::TARGET_QUERIES, $mark($r['pass']['queries'])],
            ['JSON vs snapshot', $r['response']['snapshot'], 'identical', $mark($r['pass']['json'])],
        ]);

        $dir = base_path('benchmarks/results');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $name = 'recap-'.($r['label'] ?: 'run').'-'.now()->format('Ymd-His').'.json';
        file_put_contents("{$dir}/{$name}", json_encode($r, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)."\n");
        $this->line("Hasil disimpan: benchmarks/results/{$name}");
    }
}

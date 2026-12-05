<?php

namespace App\Console\Commands;

use App\Models\Attempt;
use App\Services\AttemptService;
use Illuminate\Console\Command;

class FinalizeExpiredAttempts extends Command
{
    protected $signature = 'tka:finalize-expired';

    protected $description = 'Tutup sesi tryout yang waktunya sudah habis tapi ditinggal siswa';

    public function handle(AttemptService $service): int
    {
        $count = 0;

        Attempt::where('status', Attempt::IN_PROGRESS)
            ->whereHas('sections', fn ($q) => $q->whereNull('finished_at')->where('deadline_at', '<', now()->subMinute()))
            ->chunkById(100, function ($attempts) use ($service, &$count) {
                foreach ($attempts as $attempt) {
                    // Tutup hanya sesi yang sudah lewat batas waktu; sesi lain menunggu siswa kembali.
                    foreach ($attempt->sections()->whereNull('finished_at')->where('deadline_at', '<', now()->subMinute())->get() as $section) {
                        $service->finishSection($section);
                        $count++;
                    }
                }
            });

        $this->info("{$count} sesi ditutup.");

        return self::SUCCESS;
    }
}

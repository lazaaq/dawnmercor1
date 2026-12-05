<?php

namespace App\Console\Commands;

use App\Services\TryoutImporter;
use Illuminate\Console\Command;

class ImportTryout extends Command
{
    protected $signature = 'tka:import {file : Path file JSON paket tryout} {--replace : Timpa paket yang sudah punya peserta}';

    protected $description = 'Impor / perbarui paket tryout TKA dari file JSON';

    public function handle(TryoutImporter $importer): int
    {
        $path = $this->argument('file');

        if (! is_file($path)) {
            $this->error("File tidak ditemukan: {$path}");

            return self::FAILURE;
        }

        $data = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);

        if ($this->option('replace') && ! $this->confirm('Semua hasil peserta untuk paket ini akan dihapus. Lanjutkan?')) {
            return self::FAILURE;
        }

        try {
            $tryout = $importer->import($data, (bool) $this->option('replace'));
        } catch (\InvalidArgumentException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info("Tryout '{$tryout->title}' berhasil diimpor ({$tryout->sections()->count()} mapel).");

        return self::SUCCESS;
    }
}

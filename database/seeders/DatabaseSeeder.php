<?php

namespace Database\Seeders;

use App\Models\Participant;
use App\Models\School;
use App\Models\Tryout;
use App\Models\User;
use App\Services\TryoutImporter;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(SubjectSeeder::class);

        $importer = app(TryoutImporter::class);
        foreach (glob(database_path('data/*.json')) as $file) {
            $data = json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
            // Lewati paket yang sudah ada agar seeding ulang tidak menghapus hasil peserta.
            if (! Tryout::where('slug', $data['tryout']['slug'])->exists()) {
                $importer->import($data);
            }
        }

        // Data demo untuk development. Jangan dipakai di production.
        if (! app()->isProduction()) {
            $this->seedDemo();
        }
    }

    private function seedDemo(): void
    {
        $school = School::firstOrCreate(['npsn' => '20100001'], ['name' => 'SMA Negeri 1 Contoh', 'city' => 'Kota Contoh']);

        User::updateOrCreate(['email' => 'sekolah@tka.test'], [
            'name' => 'Operator SMAN 1 Contoh',
            'password' => 'password',
            'school' => $school->name,
            'email_verified_at' => now(),
        ])->forceFill(['role' => User::ROLE_SCHOOL, 'school_id' => $school->id])->save();

        User::updateOrCreate(['email' => 'admin@tka.test'], [
            'name' => 'Superadmin TKA',
            'password' => 'password',
            'email_verified_at' => now(),
        ])->forceFill(['role' => User::ROLE_SUPERADMIN])->save();

        $tryout = Tryout::where('slug', 'tka-sma-paket-1')->first();
        if ($tryout) {
            $event = $school->events()->firstOrCreate(['slug' => 'tryout-tka-serentak-demo'], [
                'name' => 'Tryout TKA Serentak (Demo)',
                'description' => 'Event demo untuk mencoba alur token sekolah.',
                'tryout_id' => $tryout->id,
                'code' => 'DEMO-TKA7',
                'quota' => 100,
                'proctor_quota' => 5,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addDays(30),
            ]);
            $event->syncParticipants();

            // Nomor peserta tetap untuk mencoba alur siswa di lokal: DEM-001 … DEM-005 (token DEMO-TKA7).
            foreach (range(1, 5) as $i) {
                $number = sprintf('DEM-%03d', $i);
                if (! Participant::where('number', $number)->exists()) {
                    $event->participants()->where('number', 'not like', 'DEM-%')->orderBy('id')->first()?->update(['number' => $number]);
                }
            }
        }
    }
}

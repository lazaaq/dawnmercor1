<?php

namespace Database\Seeders;

use App\Models\Subject;
use Illuminate\Database\Seeder;

class SubjectSeeder extends Seeder
{
    /** Mata pelajaran TKA jenjang SMA/sederajat: 3 wajib + mapel pilihan. */
    public function run(): void
    {
        $subjects = [
            ['bahasa-indonesia', 'Bahasa Indonesia', true, 'wajib', 'Membaca, memahami, dan menalar teks berbahasa Indonesia.'],
            ['matematika', 'Matematika', true, 'wajib', 'Bilangan, aljabar, geometri, statistika, dan peluang.'],
            ['bahasa-inggris', 'Bahasa Inggris', true, 'wajib', 'Reading comprehension dan penggunaan bahasa Inggris.'],
            ['matematika-lanjut', 'Matematika Tingkat Lanjut', false, 'mipa', 'Materi matematika pendalaman.'],
            ['fisika', 'Fisika', false, 'mipa', 'Mekanika, energi, gelombang, listrik, dan fisika modern.'],
            ['kimia', 'Kimia', false, 'mipa', 'Struktur atom, ikatan, stoikiometri, asam basa.'],
            ['biologi', 'Biologi', false, 'mipa', 'Sel, genetika, ekologi, dan sistem organ.'],
            ['ekonomi', 'Ekonomi', false, 'ips', 'Konsep ekonomi, pasar, moneter, dan fiskal.'],
            ['sosiologi', 'Sosiologi', false, 'ips', 'Interaksi sosial, kelompok, dan perubahan sosial.'],
            ['geografi', 'Geografi', false, 'ips', 'Fenomena geosfer, peta, dan wilayah.'],
            ['sejarah', 'Sejarah', false, 'ips', 'Sejarah Indonesia dan dunia.'],
            ['antropologi', 'Antropologi', false, 'ips', 'Kebudayaan dan masyarakat.'],
            ['ppkn', 'Pendidikan Pancasila dan Kewarganegaraan', false, 'ips', 'Pancasila, UUD 1945, dan kewarganegaraan.'],
            ['bahasa-indonesia-lanjut', 'Bahasa Indonesia Tingkat Lanjut', false, 'bahasa', 'Pendalaman kebahasaan dan sastra.'],
            ['bahasa-inggris-lanjut', 'Bahasa Inggris Tingkat Lanjut', false, 'bahasa', 'Advanced English.'],
            ['bahasa-arab', 'Bahasa Arab', false, 'bahasa', null],
            ['bahasa-jepang', 'Bahasa Jepang', false, 'bahasa', null],
            ['bahasa-jerman', 'Bahasa Jerman', false, 'bahasa', null],
            ['bahasa-prancis', 'Bahasa Prancis', false, 'bahasa', null],
            ['bahasa-korea', 'Bahasa Korea', false, 'bahasa', null],
            ['bahasa-mandarin', 'Bahasa Mandarin', false, 'bahasa', null],
        ];

        foreach ($subjects as $i => [$code, $name, $mandatory, $group, $description]) {
            Subject::updateOrCreate(['code' => $code], [
                'name' => $name,
                'is_mandatory' => $mandatory,
                'group' => $group,
                'description' => $description,
                'sort' => $i + 1,
            ]);
        }
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Event kini milik satu sekolah dan memuat tokennya sendiri (kode + kuota siswa + cadangan pengawas).
 * Setiap baris event_tokens lama diubah menjadi event milik sekolahnya.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->foreignId('school_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
            $table->string('code', 20)->nullable()->unique()->after('tryout_id');
            $table->unsignedInteger('quota')->default(0)->after('code');          // jumlah siswa
            $table->unsignedInteger('proctor_quota')->default(0)->after('quota'); // cadangan pengawas
        });

        DB::transaction(function () {
            foreach (DB::table('events')->orderBy('id')->get() as $event) {
                $tokens = DB::table('event_tokens')->where('event_id', $event->id)->orderBy('id')->get();

                foreach ($tokens as $i => $token) {
                    $data = ['school_id' => $token->school_id, 'code' => $token->code, 'quota' => $token->quota];

                    if ($i === 0) {
                        DB::table('events')->where('id', $event->id)->update($data);
                        $eventId = $event->id;
                    } else {
                        // Token tambahan → event baru (salinan) untuk sekolah tersebut.
                        $eventId = DB::table('events')->insertGetId([
                            ...collect((array) $event)->except(['id', 'slug', 'school_id', 'code', 'quota', 'proctor_quota'])->all(),
                            ...$data,
                            'slug' => $event->slug.'-'.$token->school_id,
                        ]);
                        DB::table('attempts')->where('event_token_id', $token->id)->update(['event_id' => $eventId]);
                    }
                }

                if ($tokens->isEmpty()) {
                    DB::table('events')->where('id', $event->id)->delete(); // tanpa sekolah = tidak terpakai
                }
            }
        });

        Schema::table('attempts', function (Blueprint $table) {
            // MySQL: foreign key harus dilepas dulu sebelum index yang dipakainya dihapus.
            $table->dropForeign(['event_token_id']);
            $table->dropIndex(['event_token_id', 'status']);
            $table->dropColumn('event_token_id');
        });

        Schema::dropIfExists('event_tokens');

        Schema::table('events', function (Blueprint $table) {
            $table->foreignId('school_id')->nullable(false)->change();
            $table->string('code', 20)->nullable(false)->change();
            $table->index(['school_id', 'starts_at']);
        });
    }

    public function down(): void
    {
        Schema::create('event_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('school_id')->constrained()->cascadeOnDelete();
            $table->string('code', 20)->unique();
            $table->unsignedInteger('quota');
            $table->timestamps();
            $table->unique(['event_id', 'school_id']);
        });

        Schema::table('attempts', function (Blueprint $table) {
            $table->foreignId('event_token_id')->nullable()->after('event_id')->constrained()->nullOnDelete();
            $table->index(['event_token_id', 'status']);
        });

        foreach (DB::table('events')->get() as $event) {
            $tokenId = DB::table('event_tokens')->insertGetId([
                'event_id' => $event->id,
                'school_id' => $event->school_id,
                'code' => $event->code,
                'quota' => $event->quota + $event->proctor_quota,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('attempts')->where('event_id', $event->id)->update(['event_token_id' => $tokenId]);
        }

        Schema::table('events', function (Blueprint $table) {
            $table->dropIndex(['school_id', 'starts_at']);
            $table->dropUnique(['code']);
            $table->dropConstrainedForeignId('school_id');
            $table->dropColumn(['code', 'quota', 'proctor_quota']);
        });
    }
};

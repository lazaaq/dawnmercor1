<?php

use App\Models\Event;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Siswa tidak lagi punya akun: masuk ujian dengan nomor peserta (dibuat sistem per event) + nama lengkap,
 * lalu token event dari pengawas. Satu nomor peserta = satu attempt.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->string('number', 12)->unique();
            $table->string('name')->nullable();          // diisi siswa saat pertama masuk, lalu dikunci
            $table->unsignedInteger('reentries')->default(0); // masuk ulang dari perangkat/sesi lain
            $table->timestamp('entered_at')->nullable();
            $table->timestamp('last_entered_at')->nullable();
            $table->timestamps();
            $table->index('event_id');
        });

        Schema::table('attempts', function (Blueprint $table) {
            $table->foreignId('participant_id')->nullable()->unique()->after('user_id')->constrained()->cascadeOnDelete();
        });

        Schema::table('attempts', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->change();
        });

        // Event yang sudah ada langsung mendapat nomor peserta sebanyak kapasitasnya.
        Event::query()->each(fn (Event $event) => $event->syncParticipants());
    }

    public function down(): void
    {
        Schema::table('attempts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('participant_id');
        });

        Schema::dropIfExists('participants');
    }
};

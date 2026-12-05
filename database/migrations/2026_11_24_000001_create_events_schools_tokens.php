<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Sekolah peserta. Akun operator sekolah = users.role "school" + users.school_id.
        Schema::create('schools', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('npsn', 20)->nullable()->unique();
            $table->string('city')->nullable();
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('school_id')->nullable()->after('grade')->constrained()->nullOnDelete();
        });

        // Event tryout: satu paket soal + jadwal pelaksanaan.
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->foreignId('tryout_id')->constrained()->restrictOnDelete();
            $table->timestamp('starts_at');
            $table->timestamp('ends_at');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['is_active', 'starts_at', 'ends_at']);
        });

        // Token per sekolah per event, dipakai banyak siswa sampai kuota habis.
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
            $table->foreignId('event_id')->nullable()->after('tryout_id')->constrained()->cascadeOnDelete();
            $table->foreignId('event_token_id')->nullable()->after('event_id')->constrained()->nullOnDelete();
            // Satu siswa hanya sekali per event.
            $table->unique(['event_id', 'user_id']);
            $table->index(['event_token_id', 'status']);
        });

        // Jadwal kini milik event; paket tryout hanya bank soal.
        Schema::table('tryouts', function (Blueprint $table) {
            $table->dropColumn(['opens_at', 'closes_at']);
        });

        DB::table('users')->where('role', 'admin')->update(['role' => 'superadmin']);
    }

    public function down(): void
    {
        DB::table('users')->where('role', 'superadmin')->update(['role' => 'admin']);

        Schema::table('tryouts', function (Blueprint $table) {
            $table->timestamp('opens_at')->nullable();
            $table->timestamp('closes_at')->nullable();
        });

        Schema::table('attempts', function (Blueprint $table) {
            $table->dropUnique(['event_id', 'user_id']);
            $table->dropIndex(['event_token_id', 'status']);
            $table->dropConstrainedForeignId('event_token_id');
            $table->dropConstrainedForeignId('event_id');
        });

        Schema::dropIfExists('event_tokens');
        Schema::dropIfExists('events');

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('school_id');
        });

        Schema::dropIfExists('schools');
    }
};

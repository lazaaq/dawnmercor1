<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('student')->after('password')->index();
            $table->string('school')->nullable()->after('role');
            $table->string('grade', 20)->nullable()->after('school');
        });

        // Mata pelajaran TKA SMA (wajib & pilihan)
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->boolean('is_mandatory')->default(false);
            $table->string('group', 40)->nullable(); // mipa, ips, bahasa, vokasi
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
        });

        // Paket tryout
        Schema::create('tryouts', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedTinyInteger('elective_count')->default(2);
            $table->boolean('is_published')->default(false)->index();
            $table->timestamp('opens_at')->nullable();
            $table->timestamp('closes_at')->nullable();
            $table->timestamps();
        });

        // Satu sesi per mata pelajaran di dalam paket tryout
        Schema::create('tryout_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tryout_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('duration_minutes');
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
            $table->unique(['tryout_id', 'subject_id']);
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tryout_section_id')->constrained()->cascadeOnDelete();
            // single = pilihan ganda, complex = pilihan ganda kompleks (lebih dari satu jawaban benar)
            $table->string('type', 20)->default('single');
            $table->text('stimulus')->nullable();
            $table->text('body');
            $table->text('explanation')->nullable();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
            $table->index(['tryout_section_id', 'sort']);
        });

        Schema::create('question_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->text('body');
            $table->boolean('is_correct')->default(false);
            $table->unsignedTinyInteger('sort')->default(0);
            $table->timestamps();
        });

        Schema::create('attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tryout_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20)->default('in_progress')->index(); // in_progress, finished
            $table->decimal('score', 5, 2)->nullable();
            $table->timestamp('started_at');
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
            $table->index(['tryout_id', 'status', 'score']);
            $table->index(['user_id', 'tryout_id']);
        });

        Schema::create('attempt_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tryout_section_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('deadline_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->unsignedSmallInteger('correct')->default(0);
            $table->unsignedSmallInteger('wrong')->default(0);
            $table->unsignedSmallInteger('blank')->default(0);
            $table->decimal('score', 5, 2)->nullable();
            $table->timestamps();
            $table->unique(['attempt_id', 'tryout_section_id']);
        });

        Schema::create('attempt_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_section_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->json('option_ids')->nullable();
            $table->boolean('is_flagged')->default(false);
            $table->boolean('is_correct')->nullable();
            $table->timestamps();
            $table->unique(['attempt_section_id', 'question_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attempt_answers');
        Schema::dropIfExists('attempt_sections');
        Schema::dropIfExists('attempts');
        Schema::dropIfExists('question_options');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('tryout_sections');
        Schema::dropIfExists('tryouts');
        Schema::dropIfExists('subjects');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'school', 'grade']);
        });
    }
};

<?php

use App\Http\Controllers\Admin\EventController as AdminEvent;
use App\Http\Controllers\Admin\ImportController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Admin\SchoolController as AdminSchool;
use App\Http\Controllers\Admin\SectionController;
use App\Http\Controllers\Admin\TryoutController as AdminTryout;
use App\Http\Controllers\AttemptController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ParticipantController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\School\SchoolController;
use App\Models\Subject;
use App\Models\Tryout;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'subjects' => Subject::orderBy('sort')->get(['name', 'is_mandatory', 'group']),
        'packageCount' => Tryout::where('is_published', true)->count(),
    ]);
})->name('home');

Route::middleware('auth')->group(function () {
    // Mengarahkan ke beranda sesuai peran.
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// ---------- Siswa (tanpa akun: nama + nomor peserta, lalu token dari pengawas) ----------
Route::get('/peserta', [ParticipantController::class, 'create'])->name('participant.enter');
Route::post('/peserta', [ParticipantController::class, 'store'])
    ->middleware('throttle:participant-entry')
    ->name('participant.store');

Route::middleware('participant')->group(function () {
    Route::get('/ruang-tunggu', [ParticipantController::class, 'waiting'])->name('participant.waiting');
    Route::post('/ruang-tunggu', [ParticipantController::class, 'start'])
        ->middleware('throttle:participant-token')
        ->name('participant.start');
    Route::post('/peserta/keluar', [ParticipantController::class, 'leave'])->name('participant.leave');

    Route::prefix('/ujian/{attempt}')->name('attempts.')->group(function () {
        Route::get('/', [AttemptController::class, 'play'])->name('play');
        Route::get('/hasil', [AttemptController::class, 'result'])->name('result');
        Route::post('/sesi/{section}/mulai', [AttemptController::class, 'begin'])->name('begin');
        Route::put('/sesi/{section}/jawaban', [AttemptController::class, 'answer'])
            ->middleware('throttle:participant-answers')
            ->name('answer');
        Route::post('/sesi/{section}/selesai', [AttemptController::class, 'finish'])->name('finish');
        Route::get('/sesi/{section}/pembahasan', [AttemptController::class, 'review'])->name('review');
    });
});

// Alamat lama siswa (sebelum tanpa akun).
Route::redirect('/tryout', '/peserta');
Route::redirect('/hasil', '/peserta');
Route::redirect('/riwayat', '/peserta');

// ---------- Sekolah ----------
Route::middleware(['auth', 'role:school'])->prefix('sekolah')->name('school.')->group(function () {
    Route::get('/', [SchoolController::class, 'dashboard'])->name('dashboard');
    Route::get('/event/{event}', [SchoolController::class, 'event'])->name('events.show');
    Route::get('/event/{event}/ekspor', [SchoolController::class, 'export'])->name('events.export');
    Route::get('/event/{event}/kartu', [SchoolController::class, 'cards'])->name('events.cards');
    // Rekap nilai (JSON) untuk dasbor / integrasi.
    Route::get('/event/{event}/rekap', [SchoolController::class, 'recap'])->name('events.recap');
});

// ---------- Superadmin ----------
Route::middleware(['auth', 'role:superadmin'])->prefix('admin')->name('admin.')->group(function () {
    // Beranda superadmin = daftar sekolah.
    Route::redirect('/', '/admin/sekolah')->name('dashboard');

    Route::get('/sekolah', [AdminSchool::class, 'index'])->name('schools.index');
    Route::post('/sekolah', [AdminSchool::class, 'store'])->name('schools.store');
    Route::get('/sekolah/{school}/edit', [AdminSchool::class, 'edit'])->name('schools.edit');
    Route::get('/sekolah/{school}/pengaturan', [AdminSchool::class, 'settings'])->name('schools.settings');
    Route::put('/sekolah/{school}', [AdminSchool::class, 'update'])->name('schools.update');
    Route::post('/sekolah/{school}/reset-password', [AdminSchool::class, 'resetPassword'])->name('schools.reset-password');
    Route::delete('/sekolah/{school}', [AdminSchool::class, 'destroy'])->name('schools.destroy');

    // Event (+ token) selalu milik sekolah: dibuat dari halaman kelola sekolah.
    Route::post('/sekolah/{school}/event', [AdminEvent::class, 'store'])->name('events.store');
    Route::get('/event/{event}/edit', [AdminEvent::class, 'edit'])->name('events.edit');
    Route::put('/event/{event}', [AdminEvent::class, 'update'])->name('events.update');
    Route::delete('/event/{event}', [AdminEvent::class, 'destroy'])->name('events.destroy');
    Route::get('/event/{event}/peserta', [AdminEvent::class, 'attempts'])->name('events.attempts');
    Route::get('/event/{event}/ekspor', [AdminEvent::class, 'export'])->name('events.export');
    Route::get('/event/{event}/kartu', [AdminEvent::class, 'cards'])->name('events.cards');
    // Rekap nilai (JSON): ringkasan, statistik mapel & soal, sebaran, ranking.
    Route::get('/event/{event}/rekap', [AdminEvent::class, 'recap'])->name('events.recap');

    Route::get('/impor', [ImportController::class, 'create'])->name('import.create');
    Route::post('/impor', [ImportController::class, 'store'])->name('import.store');

    Route::resource('tryout', AdminTryout::class)
        ->except('show')
        ->parameters(['tryout' => 'tryout'])
        ->names('tryouts');
    Route::get('/tryout/{tryout}/ekspor', [AdminTryout::class, 'export'])->name('tryouts.export');

    Route::post('/tryout/{tryout}/mapel', [SectionController::class, 'store'])->name('sections.store');
    Route::patch('/mapel/{section}', [SectionController::class, 'update'])->name('sections.update');
    Route::post('/mapel/{section}/pindah', [SectionController::class, 'move'])->name('sections.move');
    Route::delete('/mapel/{section}', [SectionController::class, 'destroy'])->name('sections.destroy');

    Route::get('/mapel/{section}/soal', [QuestionController::class, 'index'])->name('sections.questions.index');
    Route::get('/mapel/{section}/soal/baru', [QuestionController::class, 'create'])->name('sections.questions.create');
    Route::post('/mapel/{section}/soal', [QuestionController::class, 'store'])->name('sections.questions.store');
    Route::get('/soal/{question}/edit', [QuestionController::class, 'edit'])->name('questions.edit');
    Route::put('/soal/{question}', [QuestionController::class, 'update'])->name('questions.update');
    Route::post('/soal/{question}/pindah', [QuestionController::class, 'move'])->name('questions.move');
    Route::delete('/soal/{question}', [QuestionController::class, 'destroy'])->name('questions.destroy');
});

require __DIR__.'/auth.php';

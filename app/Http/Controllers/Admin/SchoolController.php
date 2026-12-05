<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attempt;
use App\Models\Event;
use App\Models\School;
use App\Models\Tryout;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SchoolController extends Controller
{
    public function index(): Response
    {
        $schools = School::with('operators:id,name,email,school_id')
            ->withCount(['events', 'attempts'])
            ->orderBy('name')
            ->get()
            ->map(fn (School $s) => [
                ...$s->only(['id', 'name', 'npsn', 'city', 'events_count', 'attempts_count']),
                'operator' => $s->operators->first()?->only(['name', 'email']),
            ]);

        return Inertia::render('Admin/Schools/Index', ['schools' => $schools]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $password = $this->temporaryPassword();

        DB::transaction(function () use ($data, $password) {
            $school = School::create(collect($data)->only(['name', 'npsn', 'city'])->all());

            $user = User::create([
                'name' => $data['operator_name'],
                'email' => $data['operator_email'],
                'password' => $password,
                'school' => $school->name,
            ]);
            $user->forceFill(['role' => User::ROLE_SCHOOL, 'school_id' => $school->id, 'email_verified_at' => now()])->save();
        });

        return back()
            ->with('success', "Sekolah {$data['name']} ditambahkan.")
            ->with('credentials', ['school' => $data['name'], 'email' => $data['operator_email'], 'password' => $password]);
    }

    /** Detail sekolah: tabel event & token (yang sedang, akan, dan sudah berjalan). */
    public function edit(School $school): Response
    {
        return Inertia::render('Admin/Schools/Edit', [
            'school' => $school->only(['id', 'name']),
            // Riwayat event & token sekolah ini (terbaru di atas).
            'events' => $school->events()
                ->with('tryout:id,title')
                ->withCount(['attempts', 'attempts as finished_count' => fn ($q) => $q->where('status', Attempt::FINISHED)])
                ->latest('starts_at')
                ->get()
                ->map(fn (Event $e) => [
                    ...$e->only(['id', 'slug', 'name', 'quota', 'proctor_quota', 'starts_at', 'ends_at']),
                    'tryout' => $e->tryout->title,
                    'capacity' => $e->capacity(),
                    // Jumlah akun yang sudah memakai token event ini.
                    'used' => $e->attempts_count,
                    'finished' => $e->finished_count,
                    'status' => $e->status(),
                ]),
            'tryouts' => Tryout::where('is_published', true)->orderBy('title')->get(['id', 'title']),
        ]);
    }

    /** Pengaturan sekolah: data sekolah & operator, password operator, hapus sekolah. */
    public function settings(School $school): Response
    {
        $operator = $school->operators()->first();

        return Inertia::render('Admin/Schools/Settings', [
            'school' => [
                ...$school->only(['id', 'name', 'npsn', 'city']),
                'operator_name' => $operator?->name,
                'operator_email' => $operator?->email,
            ],
            'deletable' => ! $school->attempts()->exists(),
        ]);
    }

    public function update(Request $request, School $school): RedirectResponse
    {
        $operator = $school->operators()->first();
        $data = $this->validated($request, $school, $operator);

        DB::transaction(function () use ($school, $operator, $data) {
            $school->update(collect($data)->only(['name', 'npsn', 'city'])->all());

            if ($operator) {
                $operator->update(['name' => $data['operator_name'], 'email' => $data['operator_email'], 'school' => $school->name]);
            }
        });

        return back()->with('success', 'Data sekolah disimpan.');
    }

    public function resetPassword(School $school): RedirectResponse
    {
        $operator = $school->operators()->firstOrFail();
        $password = $this->temporaryPassword();
        $operator->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();

        return back()
            ->with('success', 'Password operator diganti.')
            ->with('credentials', ['school' => $school->name, 'email' => $operator->email, 'password' => $password, 'reset' => true]);
    }

    public function destroy(School $school): RedirectResponse
    {
        if ($school->attempts()->exists()) {
            return back()->with('error', 'Sekolah sudah punya siswa peserta event sehingga tidak bisa dihapus.');
        }

        DB::transaction(function () use ($school) {
            $school->operators()->delete();
            $school->delete();
        });

        return redirect()->route('admin.schools.index')->with('success', 'Sekolah dihapus.');
    }

    private function validated(Request $request, ?School $school = null, ?User $operator = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'npsn' => ['nullable', 'string', 'max:20', Rule::unique('schools', 'npsn')->ignore($school?->id)],
            'city' => ['nullable', 'string', 'max:100'],
            'operator_name' => ['required', 'string', 'max:255'],
            'operator_email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($operator?->id)],
        ], [], [
            'name' => 'nama sekolah',
            'city' => 'kota/kabupaten',
            'operator_name' => 'nama operator',
            'operator_email' => 'email operator',
        ]);
    }

    /** Password sementara yang mudah dibacakan: tanpa karakter mirip. */
    private function temporaryPassword(): string
    {
        $alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';

        return collect(range(1, 12))->map(fn () => $alphabet[random_int(0, strlen($alphabet) - 1)])->join('');
    }
}

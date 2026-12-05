<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attempt;
use App\Models\Subject;
use App\Models\Tryout;
use App\Services\TryoutImporter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TryoutController extends Controller
{
    /** Durasi awal mapel wajib saat paket baru dibuat (bisa diubah admin). */
    private const DEFAULT_DURATION = 30;

    public function index(): Response
    {
        $tryouts = Tryout::withCount([
            'sections',
            'events',
            'attempts as finished_count' => fn ($q) => $q->where('status', Attempt::FINISHED),
            'attempts as in_progress_count' => fn ($q) => $q->where('status', Attempt::IN_PROGRESS),
        ])
            ->addSelect(['questions_count' => DB::table('questions')
                ->join('tryout_sections', 'tryout_sections.id', '=', 'questions.tryout_section_id')
                ->whereColumn('tryout_sections.tryout_id', 'tryouts.id')
                ->selectRaw('count(*)')])
            ->latest()
            ->get()
            ->map(fn (Tryout $t) => [
                ...$t->only(['id', 'slug', 'title', 'is_published', 'sections_count', 'finished_count', 'in_progress_count', 'elective_count', 'events_count']),
                'questions_count' => (int) $t->questions_count,
            ]);

        return Inertia::render('Admin/Tryouts/Index', ['tryouts' => $tryouts]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Tryouts/Create', [
            'mandatory' => Subject::where('is_mandatory', true)->orderBy('sort')->pluck('name'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['slug'] = ($data['slug'] ?? null) ?: $this->uniqueSlug($data['title']);
        $data['is_published'] = false; // tandai siap setelah soal diisi

        $tryout = DB::transaction(function () use ($data) {
            $tryout = Tryout::create($data);

            // Paket TKA selalu memuat mapel wajib.
            Subject::where('is_mandatory', true)->orderBy('sort')->get()
                ->each(fn (Subject $s, int $i) => $tryout->sections()->create([
                    'subject_id' => $s->id,
                    'duration_minutes' => self::DEFAULT_DURATION,
                    'sort' => $i + 1,
                ]));

            return $tryout;
        });

        return redirect()->route('admin.tryouts.edit', $tryout)
            ->with('success', 'Paket dibuat. Tambahkan mapel pilihan dan soal, lalu terbitkan.');
    }

    public function edit(Tryout $tryout): Response
    {
        $tryout->load(['sections' => fn ($q) => $q->with('subject')->withCount('questions')]);

        $usedIds = $tryout->sections->pluck('subject_id');

        return Inertia::render('Admin/Tryouts/Edit', [
            'tryout' => $tryout->only(['id', 'slug', 'title', 'description', 'elective_count', 'is_published']),
            'events' => $tryout->events()->latest('starts_at')->get(['slug', 'name']),
            'sections' => $tryout->sections->map(fn ($s) => [
                'id' => $s->id,
                'subject' => $s->subject->name,
                'is_mandatory' => $s->subject->is_mandatory,
                'duration_minutes' => $s->duration_minutes,
                'questions_count' => $s->questions_count,
            ]),
            'availableSubjects' => Subject::whereNotIn('id', $usedIds)->orderBy('sort')->get(['id', 'name', 'group', 'is_mandatory']),
            'locked' => $tryout->isLocked(),
            'participants' => $tryout->attempts()->count(),
        ]);
    }

    public function update(Request $request, Tryout $tryout): RedirectResponse
    {
        $data = $this->validated($request, $tryout);
        $data['slug'] = ($data['slug'] ?? null) ?: $tryout->slug;

        if ($data['is_published'] ?? false) {
            $this->assertPublishable($tryout, (int) $data['elective_count']);
        } elseif ($tryout->is_published && $tryout->events()->exists()) {
            throw ValidationException::withMessages(['is_published' => 'Paket sudah dipakai event, jadi tetap harus siap dipakai.']);
        }

        $tryout->update($data);

        return redirect()->route('admin.tryouts.edit', $tryout)->with('success', 'Paket tryout disimpan.');
    }

    public function destroy(Tryout $tryout): RedirectResponse
    {
        if ($tryout->isLocked() || $tryout->events()->exists()) {
            return back()->with('error', 'Paket sudah dipakai event sehingga tidak bisa dihapus.');
        }

        $tryout->delete();

        return redirect()->route('admin.tryouts.index')->with('success', 'Paket tryout dihapus.');
    }

    public function export(Tryout $tryout, TryoutImporter $importer): StreamedResponse
    {
        $json = json_encode($importer->export($tryout), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        return response()->streamDownload(fn () => print ($json), "{$tryout->slug}.json", ['Content-Type' => 'application/json']);
    }

    private function validated(Request $request, ?Tryout $tryout = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'alpha_dash', 'max:120', 'not_in:create', Rule::unique('tryouts', 'slug')->ignore($tryout?->id)],
            'description' => ['nullable', 'string', 'max:2000'],
            'elective_count' => ['required', 'integer', 'min:0', 'max:6'],
            'is_published' => ['sometimes', 'boolean'],
        ], [], [
            'title' => 'judul',
            'elective_count' => 'jumlah mapel pilihan',
        ]);
    }

    private function assertPublishable(Tryout $tryout, int $electiveCount): void
    {
        $sections = $tryout->sections()->with('subject')->withCount('questions')->get();
        $empty = $sections->where('questions_count', 0)->pluck('subject.name');

        if ($sections->isEmpty() || $empty->isNotEmpty()) {
            throw ValidationException::withMessages([
                'is_published' => $sections->isEmpty()
                    ? 'Paket belum punya mapel.'
                    : 'Mapel berikut belum punya soal: '.$empty->join(', ').'.',
            ]);
        }

        $electives = $sections->where('subject.is_mandatory', false)->count();
        if ($electives < $electiveCount) {
            throw ValidationException::withMessages([
                'is_published' => "Peserta wajib memilih {$electiveCount} mapel pilihan, tetapi baru ada {$electives} mapel pilihan.",
            ]);
        }
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'tryout';
        $slug = $base;
        $i = 2;

        while (Tryout::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attempt;
use App\Models\Event;
use App\Models\School;
use App\Models\Tryout;
use App\Services\EventResults;
use App\Services\ScoreRecap;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Event tryout milik sekolah. Setiap event membawa satu token dengan kuota siswa + cadangan pengawas. */
class EventController extends Controller
{
    public function store(Request $request, School $school): RedirectResponse
    {
        $data = $this->validated($request);

        $event = $school->events()->create([
            ...$data,
            'slug' => $this->uniqueSlug($school->name.' '.$data['name']),
            'code' => Event::generateCode(),
        ]);
        $event->syncParticipants();

        return back()->with('success', "Event dibuat dengan token {$event->code}.");
    }

    /** Halaman kelola event: pengaturan, token, serta hasil & ranking peserta. */
    public function edit(Event $event, EventResults $results): Response
    {
        [$subjects, $rows] = $results->rows($event);
        $event->load('school:id,name')->loadCount([
            'attempts',
            'attempts as finished_count' => fn ($q) => $q->where('status', Attempt::FINISHED),
            'participants',
            'participants as entered_count' => fn ($q) => $q->whereNotNull('entered_at'),
        ]);

        return Inertia::render('Admin/Events/Edit', [
            'event' => [
                ...$event->only(['id', 'slug', 'name', 'description', 'tryout_id', 'starts_at', 'ends_at', 'is_active', 'code', 'quota', 'proctor_quota']),
                'status' => $event->status(),
                'capacity' => $event->capacity(),
                'used' => $event->attempts_count,
                'finished' => $event->finished_count,
                'participants' => $event->participants_count,
                'entered' => $event->entered_count,
            ],
            'school' => $event->school,
            'tryouts' => $this->readyTryouts($event->tryout_id),
            'locked' => $event->attempts_count > 0,
            'subjects' => $subjects,
            'rows' => $rows,
        ]);
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        // Nomor peserta yang sudah dipakai masuk tidak boleh hilang saat kapasitas dikurangi.
        $used = $event->participants()->whereNotNull('entered_at')->count();
        $data = $this->validated($request, $used);

        if ($event->isLocked() && (int) $data['tryout_id'] !== $event->tryout_id) {
            return back()->withErrors(['tryout_id' => 'Paket soal tidak bisa diganti karena event sudah punya peserta.']);
        }

        $event->update($data);
        $event->syncParticipants();

        return back()->with('success', 'Event disimpan.');
    }

    public function destroy(Event $event): RedirectResponse
    {
        if ($event->isLocked()) {
            return back()->with('error', 'Event sudah punya peserta sehingga tidak bisa dihapus. Nonaktifkan saja.');
        }

        $school = $event->school;
        $event->delete();

        return redirect()->route('admin.schools.edit', $school)->with('success', 'Event dihapus.');
    }

    /** Alamat lama halaman ranking; sekarang digabung ke halaman kelola event. */
    public function attempts(Event $event): RedirectResponse
    {
        return redirect()->to(route('admin.events.edit', $event).'#hasil');
    }

    /** Kartu nomor peserta siap cetak (dibagikan sekolah ke siswa). */
    public function cards(Event $event, EventResults $results): Response
    {
        return Inertia::render('Participant/Cards', [
            ...$results->cards($event),
            'back' => route('admin.events.edit', $event),
        ]);
    }

    /** Rekap nilai event dalam JSON. */
    public function recap(Event $event, ScoreRecap $recap): JsonResponse
    {
        return response()->json($recap->build($event));
    }

    public function export(Event $event, EventResults $results): StreamedResponse
    {
        return $results->csv($event);
    }

    private function validated(Request $request, int $used = 0): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'tryout_id' => ['required', 'integer', Rule::exists('tryouts', 'id')->where('is_published', true)],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'quota' => ['required', 'integer', 'min:1', 'max:100000'],
            'proctor_quota' => ['required', 'integer', 'min:0', 'max:1000',
                // Kapasitas baru tidak boleh lebih kecil dari jumlah nomor peserta yang sudah dipakai masuk.
                function ($attribute, $value, $fail) use ($request, $used) {
                    if ((int) $request->input('quota') + (int) $value < $used) {
                        $fail("Kuota siswa + pengawas minimal {$used} (sudah dipakai {$used} nomor peserta).");
                    }
                }],
            'is_active' => ['boolean'],
        ], [
            'tryout_id.exists' => 'Pilih paket soal yang sudah ditandai siap dipakai.',
        ], [
            'name' => 'nama event',
            'tryout_id' => 'paket soal',
            'starts_at' => 'waktu mulai',
            'ends_at' => 'waktu selesai',
            'quota' => 'kuota siswa',
            'proctor_quota' => 'kuota pengawas',
        ]);
    }

    private function readyTryouts(?int $includeId = null)
    {
        return Tryout::where('is_published', true)
            ->when($includeId, fn ($q) => $q->orWhere('id', $includeId))
            ->orderBy('title')
            ->get(['id', 'title']);
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'event';
        $slug = $base;
        $i = 2;

        while (Event::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}

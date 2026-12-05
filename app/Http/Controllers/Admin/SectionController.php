<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Tryout;
use App\Models\TryoutSection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SectionController extends Controller
{
    public function store(Request $request, Tryout $tryout): RedirectResponse
    {
        if ($tryout->isLocked()) {
            return back()->with('error', 'Paket sudah dikerjakan peserta. Mapel tidak bisa ditambah.');
        }

        $data = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:subjects,id',
                Rule::unique('tryout_sections', 'subject_id')->where('tryout_id', $tryout->id)],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:600'],
        ], ['subject_id.unique' => 'Mapel ini sudah ada di paket.'], ['subject_id' => 'mapel', 'duration_minutes' => 'durasi']);

        $tryout->sections()->create([
            ...$data,
            'sort' => (int) $tryout->sections()->reorder()->max('sort') + 1,
        ]);

        return back()->with('success', 'Mapel ditambahkan.');
    }

    public function update(Request $request, TryoutSection $section): RedirectResponse
    {
        // Durasi boleh diubah walau sudah ada peserta: sesi yang sudah berjalan memakai deadline lamanya.
        $section->update($request->validate([
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:600'],
        ], [], ['duration_minutes' => 'durasi']));

        return back()->with('success', 'Durasi mapel disimpan.');
    }

    public function move(Request $request, TryoutSection $section): RedirectResponse
    {
        $direction = $request->validate(['direction' => ['required', 'in:up,down']])['direction'];

        $siblings = $section->tryout->sections()->get()->values();
        $index = $siblings->search(fn ($s) => $s->id === $section->id);
        $target = $siblings->get($direction === 'up' ? $index - 1 : $index + 1);

        if ($target) {
            $siblings[$index] = $target;
            $siblings[$direction === 'up' ? $index - 1 : $index + 1] = $section;
            $siblings->each(fn ($s, $i) => $s->update(['sort' => $i + 1]));
        }

        return back();
    }

    public function destroy(TryoutSection $section): RedirectResponse
    {
        if ($section->tryout->isLocked()) {
            return back()->with('error', 'Paket sudah dikerjakan peserta. Mapel tidak bisa dihapus.');
        }

        $section->delete();

        return back()->with('success', 'Mapel dihapus dari paket.');
    }
}

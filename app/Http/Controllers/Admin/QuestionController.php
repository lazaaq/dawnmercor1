<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\TryoutSection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class QuestionController extends Controller
{
    public function index(TryoutSection $section): Response
    {
        $section->load('tryout', 'subject', 'questions.options');

        return Inertia::render('Admin/Questions/Index', [
            'section' => $this->sectionProps($section),
            // Isi lengkap agar admin bisa meninjau soal tanpa membuka halaman ubah satu per satu.
            'questions' => $section->questions->map(fn (Question $q) => [
                'id' => $q->id,
                'type' => $q->type,
                'stimulus' => $q->stimulus,
                'body' => $q->body,
                'explanation' => $q->explanation,
                'options' => $q->options->map(fn ($o) => ['id' => $o->id, 'body' => $o->body, 'is_correct' => $o->is_correct])->values(),
            ]),
        ]);
    }

    public function create(TryoutSection $section): Response|RedirectResponse
    {
        $section->load('tryout', 'subject');

        if ($section->tryout->isLocked()) {
            return redirect()->route('admin.sections.questions.index', $section)
                ->with('error', 'Paket sudah dikerjakan peserta. Soal tidak bisa ditambah.');
        }

        return Inertia::render('Admin/Questions/Form', [
            'section' => $this->sectionProps($section),
            'question' => null,
        ]);
    }

    public function store(Request $request, TryoutSection $section): RedirectResponse
    {
        if ($section->tryout->isLocked()) {
            return back()->with('error', 'Paket sudah dikerjakan peserta. Soal tidak bisa ditambah.');
        }

        $data = $this->validated($request);

        DB::transaction(function () use ($section, $data) {
            $question = $section->questions()->create([
                ...collect($data)->only(['type', 'stimulus', 'body', 'explanation'])->all(),
                'sort' => (int) $section->questions()->reorder()->max('sort') + 1,
            ]);
            $this->syncOptions($question, $data['options'], false);
        });

        $route = $request->boolean('add_another')
            ? redirect()->route('admin.sections.questions.create', $section)
            : redirect()->route('admin.sections.questions.index', $section);

        return $route->with('success', 'Soal ditambahkan.');
    }

    public function edit(Question $question): Response
    {
        $question->load('section.tryout', 'section.subject', 'options');

        // Navigasi soal sebelumnya/berikutnya dalam mapel yang sama (urut sesuai daftar soal).
        $ids = $question->section->questions()->pluck('id')->values();
        $position = $ids->search($question->id);

        return Inertia::render('Admin/Questions/Form', [
            'section' => $this->sectionProps($question->section),
            'nav' => [
                'prev' => $position > 0 ? $ids[$position - 1] : null,
                'next' => $ids->get($position + 1),
                'number' => $position + 1,
                'total' => $ids->count(),
            ],
            'question' => [
                ...$question->only(['id', 'type', 'stimulus', 'body', 'explanation']),
                'options' => $question->options->map(fn ($o) => [
                    'id' => $o->id,
                    'body' => $o->body,
                    'is_correct' => $o->is_correct,
                ]),
            ],
        ]);
    }

    public function update(Request $request, Question $question): RedirectResponse
    {
        $data = $this->validated($request);
        $locked = $question->section->tryout->isLocked();

        DB::transaction(function () use ($question, $data, $locked) {
            $question->update(collect($data)->only(['type', 'stimulus', 'body', 'explanation'])->all());
            $this->syncOptions($question, $data['options'], $locked);
        });

        // Tetap di halaman ubah agar admin bisa lanjut ke soal berikutnya lewat navigasi panah.
        return back()->with('success', 'Soal disimpan.');
    }

    public function move(Request $request, Question $question): RedirectResponse
    {
        $direction = $request->validate(['direction' => ['required', 'in:up,down']])['direction'];

        $siblings = $question->section->questions()->get()->values();
        $index = $siblings->search(fn ($q) => $q->id === $question->id);
        $swap = $direction === 'up' ? $index - 1 : $index + 1;

        if ($target = $siblings->get($swap)) {
            $siblings[$index] = $target;
            $siblings[$swap] = $question;
            $siblings->each(fn ($q, $i) => $q->update(['sort' => $i + 1]));
        }

        return back();
    }

    public function destroy(Question $question): RedirectResponse
    {
        if ($question->section->tryout->isLocked()) {
            return back()->with('error', 'Paket sudah dikerjakan peserta. Soal tidak bisa dihapus.');
        }

        $question->delete();

        return back()->with('success', 'Soal dihapus.');
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'type' => ['required', 'in:single,complex'],
            'stimulus' => ['nullable', 'string', 'max:20000'],
            'body' => ['required', 'string', 'max:20000'],
            'explanation' => ['nullable', 'string', 'max:20000'],
            'options' => ['required', 'array', 'min:2', 'max:8'],
            'options.*.id' => ['nullable', 'integer'],
            'options.*.body' => ['required', 'string', 'max:5000'],
            'options.*.is_correct' => ['boolean'],
        ], [
            'options.*.body.required' => 'Isi opsi tidak boleh kosong.',
        ], [
            'body' => 'pertanyaan',
            'options' => 'opsi jawaban',
        ]);

        $correct = collect($data['options'])->filter(fn ($o) => $o['is_correct'] ?? false)->count();

        if ($data['type'] === Question::TYPE_SINGLE && $correct !== 1) {
            throw ValidationException::withMessages(['options' => 'Pilihan ganda harus punya tepat 1 jawaban benar.']);
        }
        if ($correct < 1) {
            throw ValidationException::withMessages(['options' => 'Tandai minimal 1 jawaban benar.']);
        }

        return $data;
    }

    /**
     * Simpan opsi sesuai urutan form. Jika paket terkunci (sudah ada peserta), opsi tidak boleh
     * ditambah/dihapus karena jawaban peserta menyimpan ID opsi.
     */
    private function syncOptions(Question $question, array $options, bool $locked): void
    {
        $existing = $question->options()->get()->keyBy('id');
        $submittedIds = collect($options)->pluck('id')->filter()->map(fn ($id) => (int) $id);

        if ($submittedIds->diff($existing->keys())->isNotEmpty()) {
            throw ValidationException::withMessages(['options' => 'Opsi tidak dikenal.']);
        }

        if ($locked && ($submittedIds->count() !== count($options) || $existing->keys()->diff($submittedIds)->isNotEmpty())) {
            throw ValidationException::withMessages(['options' => 'Paket sudah dikerjakan peserta: opsi hanya boleh diubah isinya, tidak boleh ditambah atau dihapus.']);
        }

        $question->options()->whereNotIn('id', $submittedIds)->delete();

        foreach (array_values($options) as $i => $option) {
            $attributes = [
                'body' => $option['body'],
                'is_correct' => (bool) ($option['is_correct'] ?? false),
                'sort' => $i + 1,
            ];

            isset($option['id'])
                ? $existing[(int) $option['id']]->update($attributes)
                : $question->options()->create($attributes);
        }
    }

    private function sectionProps(TryoutSection $section): array
    {
        return [
            'id' => $section->id,
            'subject' => $section->subject->name,
            'duration_minutes' => $section->duration_minutes,
            'tryout' => $section->tryout->only(['slug', 'title']),
            'locked' => $section->tryout->isLocked(),
        ];
    }
}

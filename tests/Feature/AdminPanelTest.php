<?php

namespace Tests\Feature;

use App\Models\Attempt;
use App\Models\Event;
use App\Models\Question;
use App\Models\School;
use App\Models\Subject;
use App\Models\Tryout;
use App\Models\User;
use App\Services\TryoutImporter;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->admin = tap(User::factory()->create(), fn (User $u) => $u->forceFill(['role' => User::ROLE_SUPERADMIN])->save());
    }

    private function questionPayload(array $overrides = []): array
    {
        return [
            'type' => 'single',
            'stimulus' => null,
            'body' => '<p>1 + 1 = ...</p>',
            'explanation' => '2',
            'options' => [
                ['body' => '1', 'is_correct' => false],
                ['body' => '2', 'is_correct' => true],
                ['body' => '3', 'is_correct' => false],
            ],
            ...$overrides,
        ];
    }

    private function lockTryout(Tryout $tryout): void
    {
        Attempt::create(['user_id' => User::factory()->create()->id, 'tryout_id' => $tryout->id, 'started_at' => now()]);
    }

    public function test_students_cannot_open_admin_pages(): void
    {
        $student = User::factory()->create();

        $this->actingAs($student)->get(route('admin.dashboard'))->assertRedirect(route('participant.enter'));
        $this->actingAs($student)->post(route('admin.tryouts.store'), ['title' => 'X', 'elective_count' => 2])->assertForbidden();
        $this->actingAs($student)->post(route('admin.schools.store'), [])->assertForbidden();
    }

    public function test_admin_pages_render(): void
    {
        $tryout = Tryout::firstOrFail();
        $section = $tryout->sections()->first();
        $question = $section->questions()->first();

        $this->actingAs($this->admin);
        $this->get(route('admin.dashboard'))->assertRedirect('/admin/sekolah');
        $this->get(route('admin.tryouts.index'))->assertInertia(fn ($p) => $p->component('Admin/Tryouts/Index')->has('tryouts', 1));
        $this->get(route('admin.tryouts.edit', $tryout))->assertInertia(fn ($p) => $p->component('Admin/Tryouts/Edit'));
        $this->get(route('admin.events.edit', Event::firstOrFail()))->assertInertia(fn ($p) => $p->component('Admin/Events/Edit')->where('event.code', 'DEMO-TKA7')->where('event.capacity', 105));
        $this->get(route('admin.events.attempts', Event::firstOrFail()))->assertRedirect(route('admin.events.edit', Event::firstOrFail()).'#hasil');
        $this->get(route('admin.schools.index'))->assertInertia(fn ($p) => $p->component('Admin/Schools/Index')->has('schools', 1));
        $this->get(route('admin.schools.edit', School::firstOrFail()))->assertInertia(fn ($p) => $p->component('Admin/Schools/Edit')->has('events', 1));
        $this->get(route('admin.schools.settings', School::firstOrFail()))->assertInertia(fn ($p) => $p->component('Admin/Schools/Settings')->where('school.operator_email', 'sekolah@tka.test')->where('deletable', true));
        $this->get(route('admin.sections.questions.index', $section))->assertInertia(fn ($p) => $p->component('Admin/Questions/Index'));
        $this->get(route('admin.questions.edit', $question))->assertInertia(fn ($p) => $p->component('Admin/Questions/Form')
            ->where('question.options.0.is_correct', $question->options->first()->is_correct));
        $this->get(route('admin.import.create'))->assertOk();
    }

    public function test_new_tryout_gets_mandatory_sections_and_needs_questions_before_publishing(): void
    {
        $this->actingAs($this->admin)
            ->post(route('admin.tryouts.store'), ['title' => 'Paket Uji', 'elective_count' => 1])
            ->assertRedirect(route('admin.tryouts.edit', 'paket-uji'));

        $tryout = Tryout::where('slug', 'paket-uji')->firstOrFail();
        $this->assertFalse($tryout->is_published);
        $this->assertSame(['bahasa-indonesia', 'matematika', 'bahasa-inggris'],
            $tryout->sections()->with('subject')->get()->pluck('subject.code')->all());

        $publish = ['title' => 'Paket Uji', 'elective_count' => 1, 'is_published' => true];
        $this->patch(route('admin.tryouts.update', $tryout), $publish)->assertSessionHasErrors('is_published');

        foreach ($tryout->sections as $section) {
            $this->post(route('admin.sections.questions.store', $section), $this->questionPayload())->assertSessionHasNoErrors();
        }
        // Belum ada mapel pilihan padahal elective_count = 1.
        $this->patch(route('admin.tryouts.update', $tryout), $publish)->assertSessionHasErrors('is_published');

        $this->post(route('admin.sections.store', $tryout), ['subject_id' => Subject::where('code', 'fisika')->value('id'), 'duration_minutes' => 20])
            ->assertSessionHasNoErrors();
        $fisika = $tryout->sections()->reorder()->latest('id')->first();
        $this->post(route('admin.sections.questions.store', $fisika), $this->questionPayload())->assertSessionHasNoErrors();

        $this->patch(route('admin.tryouts.update', $tryout), $publish)->assertSessionHasNoErrors();
        $this->assertTrue($tryout->fresh()->is_published);
    }

    public function test_question_validation_matches_question_type(): void
    {
        $section = Tryout::firstOrFail()->sections()->first();
        $twoCorrect = [['body' => 'a', 'is_correct' => true], ['body' => 'b', 'is_correct' => true], ['body' => 'c', 'is_correct' => false]];

        $this->actingAs($this->admin);
        $this->post(route('admin.sections.questions.store', $section), $this->questionPayload(['options' => $twoCorrect]))
            ->assertSessionHasErrors('options');
        $this->post(route('admin.sections.questions.store', $section), $this->questionPayload(['type' => 'complex', 'options' => $twoCorrect]))
            ->assertSessionHasNoErrors();

        $question = Question::latest('id')->first();
        $this->assertSame('complex', $question->type);
        $this->assertSame(2, $question->options()->where('is_correct', true)->count());
    }

    public function test_locked_tryout_allows_text_and_key_edits_but_not_structure_changes(): void
    {
        $tryout = Tryout::firstOrFail();
        $this->lockTryout($tryout);
        $section = $tryout->sections()->first();
        $question = $section->questions()->with('options')->first();
        $options = $question->options->map(fn ($o, $i) => ['id' => $o->id, 'body' => "Opsi {$i}", 'is_correct' => $i === 0])->all();

        $this->actingAs($this->admin);

        $this->put(route('admin.questions.update', $question), $this->questionPayload(['options' => $options]))->assertSessionHasNoErrors();
        $this->assertSame('Opsi 0', $question->options()->first()->body);
        $this->assertTrue($question->options()->first()->is_correct);

        $this->put(route('admin.questions.update', $question), $this->questionPayload(['options' => [...$options, ['body' => 'baru', 'is_correct' => false]]]))
            ->assertSessionHasErrors('options');
        $this->put(route('admin.questions.update', $question), $this->questionPayload(['options' => array_slice($options, 0, 2)]))
            ->assertSessionHasErrors('options');

        $this->delete(route('admin.questions.destroy', $question))->assertSessionHas('error');
        $this->delete(route('admin.sections.destroy', $section))->assertSessionHas('error');
        $this->delete(route('admin.tryouts.destroy', $tryout))->assertSessionHas('error');
        $this->post(route('admin.sections.questions.store', $section), $this->questionPayload())->assertSessionHas('error');

        $this->assertModelExists($question);
        $this->assertModelExists($tryout);
    }

    public function test_option_ids_from_other_questions_are_rejected(): void
    {
        [$first, $second] = Tryout::firstOrFail()->sections()->first()->questions()->with('options')->take(2)->get();
        $foreign = $second->options->map(fn ($o, $i) => ['id' => $o->id, 'body' => 'x', 'is_correct' => $i === 0])->all();

        $this->actingAs($this->admin)
            ->put(route('admin.questions.update', $first), $this->questionPayload(['options' => $foreign]))
            ->assertSessionHasErrors('options');
        $this->assertNotSame('x', $second->options()->first()->body);
    }

    public function test_questions_can_be_reordered(): void
    {
        $section = Tryout::firstOrFail()->sections()->first();
        [$first, $second] = $section->questions()->take(2)->get();

        $this->actingAs($this->admin)->post(route('admin.questions.move', $second), ['direction' => 'up']);

        $this->assertSame([$second->id, $first->id], $section->questions()->take(2)->pluck('id')->all());
    }

    public function test_export_then_import_round_trips(): void
    {
        $tryout = Tryout::firstOrFail();
        $data = app(TryoutImporter::class)->export($tryout);
        $data['tryout']['slug'] = 'salinan';
        $data['tryout']['title'] = 'Salinan';

        $file = UploadedFile::fake()->createWithContent('paket.json', json_encode($data));

        $this->actingAs($this->admin)
            ->post(route('admin.import.store'), ['file' => $file])
            ->assertRedirect(route('admin.tryouts.edit', 'salinan'));

        $copy = Tryout::where('slug', 'salinan')->firstOrFail();
        $this->assertSame(
            Question::whereIn('tryout_section_id', $tryout->sections()->pluck('id'))->count(),
            Question::whereIn('tryout_section_id', $copy->sections()->pluck('id'))->count(),
        );
        $this->get(route('admin.tryouts.export', $copy))->assertOk()->assertHeader('content-type', 'application/json');
    }

    public function test_import_rejects_invalid_files_and_locked_tryouts(): void
    {
        $tryout = Tryout::firstOrFail();
        $this->actingAs($this->admin);

        $this->post(route('admin.import.store'), ['file' => UploadedFile::fake()->createWithContent('a.json', '{bukan json')])
            ->assertSessionHasErrors('file');
        $this->post(route('admin.import.store'), ['file' => UploadedFile::fake()->createWithContent('a.json', '{"tryout":{"slug":"x"}}')])
            ->assertSessionHasErrors('file');

        $this->lockTryout($tryout);
        $json = json_encode(app(TryoutImporter::class)->export($tryout));

        $this->post(route('admin.import.store'), ['file' => UploadedFile::fake()->createWithContent('a.json', $json)])
            ->assertSessionHasErrors('file');
        $this->assertSame(1, $tryout->attempts()->count());

        $this->post(route('admin.import.store'), ['file' => UploadedFile::fake()->createWithContent('a.json', $json), 'replace' => true])
            ->assertSessionHasNoErrors();
        $this->assertSame(0, $tryout->attempts()->count());
    }

    public function test_make_admin_command(): void
    {
        $user = User::factory()->create();

        $this->artisan('tka:make-admin', ['email' => $user->email])->assertSuccessful();
        $this->assertTrue($user->fresh()->isSuperadmin());

        $this->artisan('tka:make-admin', ['email' => $user->email, '--revoke' => true])->assertSuccessful();
        $this->assertFalse($user->fresh()->isSuperadmin());

        $this->artisan('tka:make-admin', ['email' => 'tidak-ada@example.com'])->assertFailed();
    }
}

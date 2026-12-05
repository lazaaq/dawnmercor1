<?php

namespace Tests\Feature;

use App\Models\Attempt;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Concerns\ParticipantHelpers;
use Tests\TestCase;

class TryoutFlowTest extends TestCase
{
    use ParticipantHelpers, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_full_attempt_flow_scores_correctly(): void
    {
        $this->join()->assertRedirect();

        $attempt = Attempt::firstOrFail();
        $this->assertNull($attempt->user_id);
        $this->assertCount(5, $attempt->sections);

        foreach ($attempt->sections as $i => $section) {
            $this->get(route('attempts.play', $attempt))->assertInertia(fn ($page) => $page->component('Attempt/Intro'));
            $this->post(route('attempts.begin', [$attempt, $section]))->assertRedirect(route('attempts.play', $attempt));
            $this->get(route('attempts.play', $attempt))->assertInertia(fn ($page) => $page->component('Attempt/Test')
                ->missing('questions.0.options.0.is_correct'));

            // Sesi pertama dijawab benar semua, sisanya dikosongkan.
            if ($i === 0) {
                foreach ($section->tryoutSection->questions()->with('options')->get() as $q) {
                    $this->putJson(route('attempts.answer', [$attempt, $section]), [
                        'question_id' => $q->id,
                        'option_ids' => $q->options->where('is_correct', true)->pluck('id')->all(),
                        'flagged' => false,
                    ])->assertOk();
                }
            }

            $this->post(route('attempts.finish', [$attempt, $section]))->assertRedirect();
        }

        $attempt->refresh();
        $this->assertSame(Attempt::FINISHED, $attempt->status);
        $this->assertEquals(100.0, $attempt->sections()->orderBy('sort')->first()->score);
        $this->assertEquals(20.0, $attempt->score);

        // Siswa melihat nilainya sendiri, tanpa peringkat.
        $this->get(route('attempts.result', $attempt))->assertInertia(fn ($page) => $page->component('Attempt/Result')
            ->where('participant.name', 'Budi Santoso')
            ->missing('rank'));
    }

    public function test_complex_question_needs_all_correct_options(): void
    {
        $this->join();
        $attempt = Attempt::firstOrFail();
        $section = $attempt->sections()->orderBy('sort')->first();
        $this->post(route('attempts.begin', [$attempt, $section]));

        $complex = $section->tryoutSection->questions()->where('type', 'complex')->with('options')->firstOrFail();
        $partial = $complex->options->where('is_correct', true)->pluck('id')->take(1)->all();

        $this->putJson(route('attempts.answer', [$attempt, $section]), ['question_id' => $complex->id, 'option_ids' => $partial])->assertOk();
        $this->post(route('attempts.finish', [$attempt, $section]));

        $this->assertFalse($section->answers()->where('question_id', $complex->id)->first()->is_correct);
    }

    public function test_must_pick_exact_number_of_electives(): void
    {
        $this->join(electives: 1)->assertSessionHasErrors('electives');
        $this->assertSame(0, Attempt::count());
    }

    public function test_cannot_answer_after_deadline(): void
    {
        $this->join();
        $attempt = Attempt::firstOrFail();
        $section = $attempt->sections()->orderBy('sort')->first();
        $this->post(route('attempts.begin', [$attempt, $section]));

        $this->travel(2)->hours();
        $q = $section->tryoutSection->questions()->first();
        $this->putJson(route('attempts.answer', [$attempt, $section]), ['question_id' => $q->id, 'option_ids' => []])->assertStatus(422);

        // Membuka halaman ujian menutup sesi yang kedaluwarsa dan lanjut ke sesi berikutnya.
        $this->get(route('attempts.play', $attempt))->assertRedirect(route('attempts.play', $attempt));
        $this->assertNotNull($section->fresh()->finished_at);
    }

    public function test_other_participants_cannot_open_attempt(): void
    {
        $owner = $this->participant();
        $this->join($owner);
        $attempt = Attempt::firstOrFail();

        $this->enter($this->participant(), 'Siti Lain');
        $this->get(route('attempts.play', $attempt))->assertForbidden();
        $this->putJson(route('attempts.answer', [$attempt, $attempt->sections->first()]), ['question_id' => 1, 'option_ids' => []])->assertForbidden();
    }

    public function test_exam_pages_need_participant_session(): void
    {
        $this->join();
        $attempt = Attempt::firstOrFail();

        $this->post(route('participant.leave'))->assertRedirect(route('participant.enter'));
        $this->get(route('attempts.play', $attempt))->assertRedirect(route('participant.enter'));
        $this->get(route('participant.waiting'))->assertRedirect(route('participant.enter'));
        $this->putJson(route('attempts.answer', [$attempt, $attempt->sections->first()]), ['question_id' => 1, 'option_ids' => []])->assertUnauthorized();
    }
}

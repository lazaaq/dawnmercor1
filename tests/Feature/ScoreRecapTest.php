<?php

namespace Tests\Feature;

use App\Models\Attempt;
use App\Models\AttemptSection;
use App\Models\Event;
use App\Models\School;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Concerns\ParticipantHelpers;
use Tests\TestCase;

/**
 * Kontrak JSON endpoint rekap nilai (GET /admin/event/{event}/rekap, GET /sekolah/event/{event}/rekap).
 * Optimasi performa wajib tetap lolos test ini tanpa mengubah ekspektasinya.
 */
class ScoreRecapTest extends TestCase
{
    use ParticipantHelpers, RefreshDatabase;

    private Event $event;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->event = Event::firstOrFail();
    }

    /** Peserta mengerjakan semua sesi. $answer($questionIndex, $question) mengembalikan opsi yang dipilih (null = kosong) untuk sesi pertama. */
    private function takeExam(string $name, callable $answer, bool $finish = true): Attempt
    {
        $this->flushSession();
        $this->join(name: $name)->assertRedirect();
        $attempt = Attempt::latest('id')->firstOrFail();

        foreach ($attempt->sections as $i => $section) {
            $this->post(route('attempts.begin', [$attempt, $section]));

            if ($i === 0) {
                foreach ($section->tryoutSection->questions()->with('options')->get()->values() as $q => $question) {
                    $options = $answer($q, $question);
                    if ($options !== null) {
                        $this->putJson(route('attempts.answer', [$attempt, $section]), [
                            'question_id' => $question->id, 'option_ids' => $options, 'flagged' => false,
                        ])->assertOk();
                    }
                }
            }

            if (! $finish) {
                break;
            }
            $this->post(route('attempts.finish', [$attempt, $section]));
        }

        return $attempt->refresh();
    }

    private function correctOptions($question): array
    {
        return $question->options->where('is_correct', true)->pluck('id')->all();
    }

    private function admin(): User
    {
        return User::where('role', User::ROLE_SUPERADMIN)->firstOrFail();
    }

    public function test_recap_json_contract(): void
    {
        // A: sesi pertama benar semua. B: hanya soal pertama benar, soal kedua salah. C: masih mengerjakan.
        $a = $this->takeExam('Ani', fn ($i, $q) => $this->correctOptions($q));
        $b = $this->takeExam('Budi', fn ($i, $q) => match ($i) {
            0 => $this->correctOptions($q),
            1 => [$q->options->firstWhere('is_correct', false)->id],
            default => null,
        });
        $c = $this->takeExam('Citra', fn ($i, $q) => $i === 0 ? $this->correctOptions($q) : null, finish: false);

        $first = AttemptSection::where('attempt_id', $a->id)->orderBy('sort')->firstOrFail();
        $n = $first->tryoutSection->questions()->count();
        $subjectCode = $first->tryoutSection->subject->code;
        $bFirst = round(1 / $n * 100, 2);
        $bScore = round($bFirst / 5, 2);

        $response = $this->actingAs($this->admin())
            ->getJson(route('admin.events.recap', $this->event))
            ->assertOk()
            ->assertJsonStructure([
                'event' => ['id', 'slug', 'name', 'school', 'tryout', 'starts_at', 'ends_at'],
                'summary' => ['participants', 'finished', 'in_progress', 'average', 'median', 'highest', 'lowest'],
                'distribution' => [['from', 'to', 'count']],
                'subjects' => [['subject_id', 'code', 'name', 'is_mandatory', 'question_count', 'participants',
                    'average', 'highest', 'lowest', 'correct', 'wrong', 'blank',
                    'questions' => [['question_id', 'number', 'type', 'correct', 'wrong', 'blank', 'correct_rate',
                        'options' => [['option_id', 'label', 'is_correct', 'picked']]]]]],
                'ranking' => [['rank', 'attempt_id', 'number', 'name', 'status', 'score', 'correct', 'wrong', 'blank', 'duration_seconds', 'scores']],
            ])
            ->assertJsonPath('event.slug', $this->event->slug)
            ->assertJsonPath('summary.participants', 3)
            ->assertJsonPath('summary.finished', 2)
            ->assertJsonPath('summary.in_progress', 1)
            ->assertJsonPath('summary.highest', 20)
            ->assertJsonPath('summary.lowest', $bScore)
            ->assertJsonPath('summary.average', round((20 + $bScore) / 2, 2))
            ->assertJsonPath('summary.median', round((20 + $bScore) / 2, 2));

        $json = $response->json();

        // Sebaran: dua peserta selesai, keduanya di 0–10 / 10–20 / 20–30.
        $this->assertCount(10, $json['distribution']);
        $this->assertSame(2, array_sum(array_column($json['distribution'], 'count')));
        $this->assertSame(1, $json['distribution'][2]['count']); // 20 masuk rentang 20–30

        // Mapel pertama: hanya sesi selesai yang dihitung (C tidak).
        $subject = collect($json['subjects'])->firstWhere('code', $subjectCode);
        $this->assertSame(2, $subject['participants']);
        $this->assertSame($n, $subject['question_count']);
        $this->assertEquals(100, $subject['highest']);
        $this->assertEquals($bFirst, $subject['lowest']);
        $this->assertSame($n + 1, $subject['correct']);
        $this->assertSame(1, $subject['wrong']);
        $this->assertSame($n - 2, $subject['blank']);

        [$q1, $q2, $q3] = $subject['questions'];
        $this->assertSame([1, 2, 0, 0, 100], [$q1['number'], $q1['correct'], $q1['wrong'], $q1['blank'], (int) $q1['correct_rate']]);
        $this->assertSame([1, 1, 0], [$q2['correct'], $q2['wrong'], $q2['blank']]);
        $this->assertEquals(50, $q2['correct_rate']);
        $this->assertSame([1, 0, 1], [$q3['correct'], $q3['wrong'], $q3['blank']]);
        $this->assertSame('A', $q1['options'][0]['label']);
        $this->assertSame([2], collect($q1['options'])->where('is_correct', true)->pluck('picked')->unique()->values()->all());

        // Mapel lain dikerjakan kosong oleh A dan B.
        $other = collect($json['subjects'])->where('participants', '>', 0)->firstWhere('code', '!=', $subjectCode);
        $this->assertEquals(0, $other['average']);

        // Ranking: selesai dulu menurut nilai, lalu yang masih mengerjakan.
        $this->assertSame([$a->id, $b->id, $c->id], array_column($json['ranking'], 'attempt_id'));
        $this->assertSame([1, 2, null], array_column($json['ranking'], 'rank'));
        $this->assertSame(['Ani', 'Budi', 'Citra'], array_column($json['ranking'], 'name'));
        $this->assertSame([Attempt::FINISHED, Attempt::FINISHED, Attempt::IN_PROGRESS], array_column($json['ranking'], 'status'));
        $this->assertSame([$n, 0, $this->questionTotal($a) - $n], [$json['ranking'][0]['correct'], $json['ranking'][0]['wrong'], $json['ranking'][0]['blank']]);
        $this->assertEquals(100, $json['ranking'][0]['scores'][$subjectCode]);
        $this->assertCount(5, $json['ranking'][0]['scores']);
        $this->assertNull($json['ranking'][2]['score']);
        $this->assertNull($json['ranking'][2]['duration_seconds']);
        $this->assertNull($json['ranking'][2]['scores'][$subjectCode]);
        $this->assertIsInt($json['ranking'][0]['duration_seconds']);
    }

    /** Jumlah soal semua sesi attempt (benar + salah + kosong). */
    private function questionTotal(Attempt $attempt): int
    {
        return (int) $attempt->sections()->get()->sum(fn ($s) => $s->correct + $s->wrong + $s->blank);
    }

    public function test_empty_event_has_null_stats(): void
    {
        $this->actingAs($this->admin())
            ->getJson(route('admin.events.recap', $this->event))
            ->assertOk()
            ->assertJsonPath('summary.participants', 0)
            ->assertJsonPath('summary.average', null)
            ->assertJsonPath('ranking', [])
            ->assertJsonPath('subjects.0.participants', 0)
            ->assertJsonPath('subjects.0.questions.0.correct_rate', null);
    }

    public function test_recap_access_is_restricted(): void
    {
        $this->getJson(route('admin.events.recap', $this->event))->assertUnauthorized();

        $operator = User::where('role', User::ROLE_SCHOOL)->firstOrFail();
        $this->actingAs($operator)->getJson(route('admin.events.recap', $this->event))->assertForbidden();
        $this->actingAs($operator)->getJson(route('school.events.recap', $this->event))->assertOk();

        $other = School::create(['name' => 'SMA Lain']);
        $stranger = User::factory()->create()->forceFill(['role' => User::ROLE_SCHOOL, 'school_id' => $other->id]);
        $stranger->save();
        $this->actingAs($stranger)->getJson(route('school.events.recap', $this->event))->assertNotFound();
    }
}

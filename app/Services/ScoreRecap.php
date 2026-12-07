<?php

namespace App\Services;

use App\Models\Attempt;
use App\Models\AttemptAnswer;
use App\Models\AttemptSection;
use App\Models\Event;
use App\Models\Tryout;
use App\Models\TryoutSection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ScoreRecap
{
    private const BUCKET = 10;

    public function build(Event $event): array
    {
        $school = $event->school;
        $tryout = $event->tryout;

        $catalog = $this->catalog($tryout);
        $attempts = $this->attempts($event);
        $catalog = $this->statistics($catalog, $attempts, $event);
        $ranking = $this->ranking($catalog, $attempts);

        $finishedScores = $this->finishedScores($ranking);

        return [
            'event' => [
                'id' => $event->id,
                'slug' => $event->slug,
                'name' => $event->name,
                'school' => $school?->name,
                'tryout' => $tryout->title,
                'starts_at' => $event->starts_at?->toIso8601String(),
                'ends_at' => $event->ends_at?->toIso8601String(),
            ],
            'summary' => $this->summary($ranking, $finishedScores),
            'distribution' => $this->distribution($finishedScores),
            'subjects' => $this->subjects($catalog),
            'ranking' => $ranking,
        ];
    }

    private function catalog(Tryout $tryout): array
    {
        $rows = DB::table("tryout_sections as ts")
            ->leftJoin("subjects as s", "s.id", "=", "ts.subject_id")
            ->leftJoin("questions as q", "q.tryout_section_id", "=", "ts.id")
            ->leftJoin("question_options as o", "o.question_id", "=", "q.id")
            ->where("ts.tryout_id", "=", $tryout->id)
            ->orderBy("ts.sort")
            ->orderBy("ts.id")
            ->orderBy("q.sort")
            ->orderBy("q.id")
            ->orderBy("o.sort")
            ->orderBy("o.id")
            ->select([
                "ts.id as section_id", 
                "s.id as subject_id", "s.code", "s.name", "s.sort", "s.is_mandatory",
                "q.id as question_id", "q.type",
                "o.id as option_id", "o.is_correct"
            ])->get();

        $catalog = [];

        foreach($rows as $row) {
            $sectionId = $row->section_id;

            if(!isset($catalog[$sectionId])) {
                $catalog[$sectionId] = [
                    'subject_id' => $row->subject_id,
                    'code' => $row->code,
                    'name' => $row->name,
                    'sort' => $row->sort,
                    'is_mandatory' => (bool) $row->is_mandatory,
                    'question_count' => 0,
                    'scores' => [],
                    'correct' => 0,
                    'wrong' => 0,
                    'blank' => 0,
                    'questions' => []
                ];
            }

            if($row->question_id == null) {
                continue;
            }

            $questions = &$catalog[$sectionId]["questions"];
            if(!isset($questions[$row->question_id])) {
                $questions[$row->question_id] = [
                    'question_id' => $row->question_id,
                    'number' => ++$catalog[$sectionId]["question_count"],
                    'type' => $row->type,
                    'correct' => 0,
                    'wrong' => 0,
                    'blank' => 0,
                    'correct_rate' => null,
                    'options' => []
                ];
            }

            if($row->option_id == null) {
                continue;
            }

            $options = &$catalog[$sectionId]["questions"][$row->question_id]["options"];
            $options[$row->option_id] = [
                'option_id' => $row->option_id,
                'label' => chr(65 + count($options)),
                'is_correct' => (bool) $row->is_correct,
                'picked' => 0,
            ];
        }

        return $catalog;
    }

    private function attempts(Event $event): Collection
    {
        return DB::table("attempts")
            ->leftJoin("participants as p", "p.id", "=", "attempts.participant_id")
            ->leftJoin("attempt_sections as s", "s.attempt_id", "=", "attempts.id")
            ->where("attempts.event_id", $event->id)
            ->orderBy("attempts.status")
            ->orderBy("attempts.score", "desc")
            ->orderBy("attempts.finished_at")
            ->orderBy("attempts.id")
            ->orderBy("s.sort")
            ->select([
                'attempts.id as attempt_id',
                'attempts.status',
                'attempts.score as attempt_score',
                'attempts.started_at',
                'attempts.finished_at',
                'p.number',
                'p.name',
                's.tryout_section_id',
                's.score',
                's.correct',
                's.wrong',
                's.blank',
                's.finished_at as section_finished_at',
            ])->get();
    }

    private function statistics(array $catalog, Collection $attempts, Event $event): array
    {
        $completedSections = [];

        foreach ($attempts as $row) {
            $id = $row->tryout_section_id;
            if ($row->section_finished_at === null || ! isset($catalog[$id])) {
                continue;
            }

            $catalog[$id]['scores'][] = (float) $row->score;
            $catalog[$id]['correct'] += $row->correct;
            $catalog[$id]['wrong'] += $row->wrong;
            $catalog[$id]['blank'] += $row->blank;
            $completedSections[$id] = ($completedSections[$id] ?? 0) + 1;
        }

        $answers = AttemptSection::query()
            ->with(['attempt', 'answers.question'])   // +2 queries
            ->whereHas('attempt', fn ($query) => $query->where('event_id', $event->id))
            ->whereNotNull('finished_at')
            ->get()
            ->toBase()
            ->flatMap(fn (AttemptSection $section) => $section->answers)
            ->whereNotNull('is_correct') // NULL = jawaban kosong, bukan salah
            ->groupBy(fn (AttemptAnswer $a) => $a->question_id.'|'.(int) $a->is_correct.'|'.$a->getRawOriginal('option_ids'))
            ->map(fn (Collection $group) => (object) [
                'question_id' => $group->first()->question_id,
                'is_correct'  => $group->first()->is_correct,
                'option_key'  => $group->first()->getRawOriginal('option_ids'),
                'total'       => $group->count(),
            ])
            ->groupBy('question_id');

        foreach ($catalog as $sectionId => &$entry) {
            $taken = $completedSections[$sectionId] ?? 0;

            foreach ($entry['questions'] as $questionId => &$question) {
                foreach ($answers[$questionId] ?? [] as $answer) {
                    $question[$answer->is_correct ? 'correct' : 'wrong'] += $answer->total;

                    foreach (json_decode($answer->option_key ?? '[]') as $optionId) {
                        if (isset($question['options'][$optionId])) {
                            $question['options'][$optionId]['picked'] += $answer->total;
                        }
                    }
                }

                $question['blank'] = $taken - $question['correct'] - $question['wrong'];
            }
            unset($question);
        }
        unset($entry);

        return $catalog;
    }

    private function subjects(array $catalog): array
    {
        return collect($catalog)
            ->sortBy([['sort', 'asc'], ['subject_id', 'asc']])
            ->map(function (array $s) {
                $taken = count($s['scores']);

                return [
                    'subject_id' => $s['subject_id'],
                    'code' => $s['code'],
                    'name' => $s['name'],
                    'is_mandatory' => $s['is_mandatory'],
                    'question_count' => $s['question_count'],
                    'participants' => $taken,
                    'average' => $taken ? round(array_sum($s['scores']) / $taken, 2) : null,
                    'highest' => $taken ? round(max($s['scores']), 2) : null,
                    'lowest' => $taken ? round(min($s['scores']), 2) : null,
                    'correct' => $s['correct'],
                    'wrong' => $s['wrong'],
                    'blank' => $s['blank'],
                    'questions' => collect($s['questions'])->map(function (array $q) use ($taken) {
                        $q['correct_rate'] = $taken ? round($q['correct'] / $taken * 100, 2) : null;
                        $q['options'] = array_values($q['options']);

                        return $q;
                    })->values()->all(),
                ];
            })
            ->values()
            ->all();
    }

    private function ranking(array $catalog, Collection $attempts): array
    {
        $ranking = [];
        $rank = 0;

        foreach ($attempts as $row) {
            $id = $row->attempt_id;

            if (! isset($ranking[$id])) {
                $finished = $row->status === Attempt::FINISHED;
                $ranking[$id] = [
                    'rank' => $finished ? ++$rank : null,
                    'attempt_id' => $id,
                    'number' => $row->number,
                    'name' => $row->name,
                    'status' => $row->status,
                    'score' => $row->attempt_score !== null ? round((float) $row->attempt_score, 2) : null,
                    'correct' => 0,
                    'wrong' => 0,
                    'blank' => 0,
                    'duration_seconds' => $finished && $row->finished_at && $row->started_at
                        ? strtotime($row->finished_at) - strtotime($row->started_at)
                        : null,
                    'scores' => [],
                ];
            }

            if ($row->tryout_section_id !== null) {
                $ranking[$id]['correct'] += $row->correct;
                $ranking[$id]['wrong'] += $row->wrong;
                $ranking[$id]['blank'] += $row->blank;
                $ranking[$id]['scores'][$catalog[$row->tryout_section_id]['code']] = $row->score !== null ? round((float) $row->score, 2) : null;
            }
        }

        return array_values($ranking);
    }

    private function finishedScores(array $ranking): array
    {
        return collect($ranking)->where('status', Attempt::FINISHED)->pluck('score')->map(fn ($s) => (float) $s)->sort()->values()->all();
    }

    private function distribution(array $finishedScores): array
    {
        $distribution = [];
        for ($from = 0; $from < 100; $from += self::BUCKET) {
            $distribution[] = ['from' => $from, 'to' => $from + self::BUCKET, 'count' => 0];
        }
        foreach ($finishedScores as $score) {
            $distribution[min((int) floor($score / self::BUCKET), count($distribution) - 1)]['count']++;
        }

        return $distribution;
    }

    private function summary(array $ranking, array $finishedScores): array
    {
        $count = count($finishedScores);

        return [
            'participants' => count($ranking),
            'finished' => $count,
            'in_progress' => count($ranking) - $count,
            'average' => $count ? round(array_sum($finishedScores) / $count, 2) : null,
            'median' => $count ? round($this->median($finishedScores), 2) : null,
            'highest' => $count ? round(max($finishedScores), 2) : null,
            'lowest' => $count ? round(min($finishedScores), 2) : null,
        ];
    }

    private function median(array $sorted): float
    {
        $n = count($sorted);
        $mid = intdiv($n, 2);

        return $n % 2 ? $sorted[$mid] : ($sorted[$mid - 1] + $sorted[$mid]) / 2;
    }
}

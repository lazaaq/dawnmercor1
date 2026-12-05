<?php

namespace App\Services;

use App\Models\Attempt;
use App\Models\Event;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Hasil & ranking peserta satu event. Dipakai panel sekolah dan superadmin. */
class EventResults
{
    /**
     * Semua peserta yang sudah memulai ujian event ini, diurutkan: selesai (nilai tertinggi, lebih cepat selesai) lalu yang masih mengerjakan.
     *
     * @return array{0: array<int, string>, 1: Collection<int, array>}
     */
    public function rows(Event $event): array
    {
        $attempts = $event->attempts()
            ->with(['participant:id,number,name,reentries', 'user:id,name,email', 'sections.tryoutSection.subject:id,name,sort'])
            ->get()
            ->sortBy([
                fn ($a, $b) => ($b->status === Attempt::FINISHED) <=> ($a->status === Attempt::FINISHED),
                fn ($a, $b) => ($b->score ?? -1) <=> ($a->score ?? -1),
                fn ($a, $b) => $a->finished_at <=> $b->finished_at,
            ])
            ->values();

        $subjects = $attempts->flatMap(fn ($a) => $a->sections->map(fn ($s) => $s->tryoutSection->subject))
            ->unique('id')->sortBy('sort')->pluck('name')->values()->all();

        $rank = 0;
        $rows = $attempts->map(function (Attempt $a) use (&$rank) {
            return [
                'id' => $a->id,
                'rank' => $a->status === Attempt::FINISHED ? ++$rank : null,
                // Peserta tanpa akun (nomor peserta); attempt lama dari akun siswa tetap ditampilkan.
                'name' => $a->participant?->name ?? $a->user?->name,
                'number' => $a->participant?->number ?? $a->user?->email,
                'reentries' => $a->participant?->reentries ?? 0,
                'status' => $a->status,
                'score' => $a->score,
                'started_at' => $a->started_at,
                'finished_at' => $a->finished_at,
                'scores' => $a->sections->mapWithKeys(fn ($s) => [$s->tryoutSection->subject->name => $s->score])->all(),
            ];
        });

        return [$subjects, $rows];
    }

    /** Data halaman cetak kartu peserta: semua nomor peserta event beserta status pemakaiannya. */
    public function cards(Event $event): array
    {
        $event->loadMissing('school:id,name');

        return [
            'event' => [
                ...$event->only(['slug', 'name', 'starts_at', 'ends_at']),
                'school' => $event->school->name,
            ],
            'entryUrl' => route('participant.enter'),
            'participants' => $event->participants()
                ->with('attempt:id,participant_id,status')
                ->orderBy('id')
                ->get(['id', 'number', 'name', 'entered_at'])
                ->map(fn ($p) => [
                    'number' => $p->number,
                    'name' => $p->name,
                    'status' => match (true) {
                        $p->attempt?->status === Attempt::FINISHED => 'finished',
                        $p->attempt !== null => 'in_progress',
                        $p->entered_at !== null => 'waiting',
                        default => 'unused',
                    },
                ]),
        ];
    }

    /** Unduhan CSV (pemisah ";" + BOM agar langsung terbaca Excel). */
    public function csv(Event $event): StreamedResponse
    {
        [$subjects, $rows] = $this->rows($event);
        $event->loadMissing('school:id,name');
        $filename = str($event->slug.'-'.$event->school?->name)->slug().'.csv';

        return response()->streamDownload(function () use ($subjects, $rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Peringkat', 'Nomor Peserta', 'Nama', 'Masuk Ulang', 'Status', 'Mulai', 'Selesai', ...$subjects, 'Nilai Akhir'], ';');

            foreach ($rows as $r) {
                fputcsv($out, [
                    $r['rank'] ?? '-',
                    $r['number'],
                    $r['name'],
                    $r['reentries'],
                    $r['status'] === Attempt::FINISHED ? 'Selesai' : 'Mengerjakan',
                    $r['started_at']?->timezone('Asia/Jakarta')->format('Y-m-d H:i'),
                    $r['finished_at']?->timezone('Asia/Jakarta')->format('Y-m-d H:i'),
                    ...array_map(fn ($s) => $r['scores'][$s] ?? '', $subjects),
                    $r['score'] ?? '',
                ], ';');
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}

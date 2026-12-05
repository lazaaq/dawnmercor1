<?php

namespace Tests\Feature\Concerns;

use App\Models\Event;
use App\Models\Participant;
use App\Models\Subject;
use Illuminate\Testing\TestResponse;

/** Alur siswa tanpa akun: nama + nomor peserta -> ruang tunggu -> token pengawas. */
trait ParticipantHelpers
{
    protected function electives(int $n = 2): array
    {
        return Subject::whereIn('code', ['fisika', 'kimia'])->limit($n)->pluck('id')->all();
    }

    protected function participant(?Event $event = null): Participant
    {
        $event ??= Event::firstOrFail();

        return $event->participants()->whereNull('entered_at')->orderBy('id')->firstOrFail();
    }

    protected function enter(Participant $participant, string $name = 'Budi Santoso'): TestResponse
    {
        return $this->post(route('participant.store'), ['name' => $name, 'number' => $participant->number]);
    }

    /** Masuk lalu langsung mulai ujian dengan token event. */
    protected function join(?Participant $participant = null, string $name = 'Budi Santoso', int $electives = 2): TestResponse
    {
        $participant ??= $this->participant();
        $this->enter($participant, $name)->assertRedirect(route('participant.waiting'));

        return $this->post(route('participant.start'), [
            'code' => strtolower(str_replace('-', ' ', $participant->event->code)),
            'electives' => $this->electives($electives),
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Attempt;
use App\Models\Event;
use App\Models\Participant;
use App\Models\School;
use App\Models\Tryout;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Concerns\ParticipantHelpers;
use Tests\TestCase;

class EventTokenTest extends TestCase
{
    use ParticipantHelpers, RefreshDatabase;

    protected Event $event;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->event = Event::firstOrFail();
    }

    private function superadmin(): User
    {
        return User::where('email', 'admin@tka.test')->firstOrFail();
    }

    private function operator(): User
    {
        return User::where('email', 'sekolah@tka.test')->firstOrFail();
    }

    private function finishAll(Attempt $attempt): void
    {
        foreach ($attempt->sections as $section) {
            $this->post(route('attempts.begin', [$attempt, $section]));
            $this->post(route('attempts.finish', [$attempt, $section]));
        }
    }

    private function otherSchoolEvent(): Event
    {
        $school = School::create(['name' => 'SMA Lain']);

        $event = $school->events()->create([
            'slug' => 'event-sma-lain', 'name' => 'Event SMA Lain', 'tryout_id' => $this->event->tryout_id,
            'code' => Event::generateCode(), 'quota' => 10, 'proctor_quota' => 0,
            'starts_at' => now()->subHour(), 'ends_at' => now()->addDay(),
        ]);
        $event->syncParticipants();

        return $event;
    }

    public function test_event_gets_participant_numbers_equal_to_capacity(): void
    {
        $this->assertSame($this->event->capacity(), $this->event->participants()->count());
        $this->assertMatchesRegularExpression('/^[A-Z2-9]{3}-[A-Z2-9]{3}$/', $this->event->participants()->where('number', 'not like', 'DEM-%')->value('number'));
        $this->assertSame(5, Participant::where('number', 'like', 'DEM-%')->count());
    }

    public function test_unknown_number_and_closed_events_are_rejected_at_entry(): void
    {
        $this->post(route('participant.store'), ['name' => 'Budi', 'number' => 'ZZZ-ZZZ'])->assertSessionHasErrors('number');
        $this->post(route('participant.store'), ['name' => '', 'number' => 'DEM-001'])->assertSessionHasErrors('name');

        $this->event->update(['starts_at' => now()->subDays(2), 'ends_at' => now()->subDay()]);
        $this->enter(Participant::where('number', 'DEM-001')->first())->assertSessionHasErrors('number');

        $this->event->update(['ends_at' => now()->addDay(), 'is_active' => false]);
        $this->enter(Participant::where('number', 'DEM-001')->first())->assertSessionHasErrors('number');

        $this->assertNull(Participant::where('number', 'DEM-001')->value('entered_at'));
    }

    public function test_wrong_or_not_yet_open_token_does_not_start_exam(): void
    {
        $this->enter(Participant::where('number', 'DEM-001')->first())->assertRedirect(route('participant.waiting'));
        $this->get(route('participant.waiting'))->assertInertia(fn ($p) => $p->component('Participant/Waiting')
            ->where('participant.number', 'DEM-001')->where('participant.name', 'Budi Santoso')->has('electives'));

        $this->post(route('participant.start'), ['code' => 'ZZZZ-ZZZZ', 'electives' => $this->electives()])->assertSessionHasErrors('code');

        // Peserta boleh menunggu sebelum event dibuka, tapi token belum bisa dipakai.
        $this->event->update(['starts_at' => now()->addHour(), 'ends_at' => now()->addDay()]);
        $this->post(route('participant.start'), ['code' => $this->event->code, 'electives' => $this->electives()])->assertSessionHasErrors('code');

        $this->assertSame(0, Attempt::count());
    }

    public function test_number_has_one_attempt_and_resumes_on_reentry(): void
    {
        $participant = Participant::where('number', 'DEM-002')->first();
        $this->join($participant, 'Budi Santoso')->assertRedirect();
        $attempt = Attempt::firstOrFail();
        $this->assertSame($participant->id, $attempt->participant_id);

        // Klik ganda pada "Mulai" tidak membuat attempt kedua.
        $this->post(route('participant.start'), ['code' => $this->event->code, 'electives' => $this->electives()])->assertRedirect(route('attempts.play', $attempt));

        // Pindah perangkat: sesi baru, nomor sama, ejaan nama beda -> lanjut ke attempt yang sama, nama tetap.
        $this->post(route('participant.leave'));
        $this->post(route('participant.store'), ['name' => 'budi s', 'number' => 'dem 002'])->assertRedirect(route('attempts.play', $attempt));
        $this->get(route('participant.waiting'))->assertRedirect(route('attempts.play', $attempt));

        $participant->refresh();
        $this->assertSame('Budi Santoso', $participant->name);
        $this->assertSame(1, $participant->reentries);
        $this->assertSame(1, Attempt::count());
    }

    public function test_capacity_change_adds_numbers_and_only_removes_unused_ones(): void
    {
        $this->actingAs($this->superadmin());
        $payload = fn (int $quota, int $proctor) => [
            'name' => $this->event->name, 'tryout_id' => $this->event->tryout_id,
            'starts_at' => $this->event->starts_at->toIso8601String(), 'ends_at' => $this->event->ends_at->toIso8601String(),
            'quota' => $quota, 'proctor_quota' => $proctor, 'is_active' => true,
        ];

        $this->put(route('admin.events.update', $this->event), $payload(110, 5))->assertSessionHasNoErrors();
        $this->assertSame(115, $this->event->participants()->count());

        auth()->logout();
        $this->join(Participant::where('number', 'DEM-003')->first());
        $this->enter(Participant::where('number', 'DEM-004')->first());

        $this->actingAs($this->superadmin());
        $this->put(route('admin.events.update', $this->event), $payload(1, 0))->assertSessionHasErrors('proctor_quota');
        $this->put(route('admin.events.update', $this->event), $payload(2, 0))->assertSessionHasNoErrors();
        $this->assertEqualsCanonicalizing(['DEM-003', 'DEM-004'], $this->event->participants()->pluck('number')->all());
    }

    public function test_roles_are_separated(): void
    {
        $this->actingAs($this->operator())->get(route('dashboard'))->assertRedirect(route('school.dashboard'));
        $this->actingAs($this->operator())->get(route('participant.waiting'))->assertRedirect(route('participant.enter'));
        $this->actingAs($this->operator())->get(route('admin.dashboard'))->assertRedirect(route('school.dashboard'));
        $this->actingAs($this->operator())->post(route('admin.events.store', School::firstOrFail()), [])->assertForbidden();

        $this->actingAs($this->superadmin())->get(route('dashboard'))->assertRedirect(route('admin.schools.index'));
        $this->actingAs($this->superadmin())->get(route('school.dashboard'))->assertRedirect(route('admin.schools.index'));
    }

    public function test_old_student_accounts_cannot_log_in_and_register_is_gone(): void
    {
        $student = User::factory()->create();

        $this->post('/login', ['email' => $student->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->get('/register')->assertNotFound();
        $this->get('/tryout')->assertRedirect('/peserta');
        $this->get('/riwayat')->assertRedirect('/peserta');
    }

    public function test_school_sees_only_its_own_events_and_can_export(): void
    {
        $this->join($this->participant(), 'Budi Peserta');
        $this->finishAll(Attempt::firstOrFail());
        $other = $this->otherSchoolEvent();
        $this->join($this->participant($other), 'Siti Sekolah Lain');

        $this->actingAs($this->operator())
            ->get(route('school.dashboard'))
            ->assertInertia(fn ($p) => $p->component('School/Dashboard')->has('events', 1)->where('events.0.code', 'DEMO-TKA7')->where('events.0.used', 1)->where('events.0.capacity', 105));

        $this->get(route('school.events.show', $this->event))
            ->assertInertia(fn ($p) => $p->component('School/Event')->has('rows', 1)->where('rows.0.name', 'Budi Peserta')->where('rows.0.rank', 1));

        $this->get(route('school.events.cards', $this->event))
            ->assertInertia(fn ($p) => $p->component('Participant/Cards')->has('participants', 105)->where('participants.0.status', 'finished')->where('participants.0.name', 'Budi Peserta')->where('participants.1.status', 'unused'));
        $this->get(route('school.events.cards', $other))->assertNotFound();

        $csv = $this->get(route('school.events.export', $this->event))->assertOk()->streamedContent();
        $this->assertStringContainsString('Budi Peserta', $csv);
        $this->assertStringNotContainsString('Siti Sekolah Lain', $csv);

        $this->get(route('school.events.show', $other))->assertNotFound();
        $this->get(route('school.events.export', $other))->assertNotFound();
    }

    public function test_ranking_is_visible_to_school_and_superadmin_only(): void
    {
        $this->join($this->participant(), 'Rina Juara');
        $attempt = Attempt::firstOrFail();
        $this->finishAll($attempt);

        $this->get(route('attempts.result', $attempt))->assertInertia(fn ($p) => $p->missing('rank'));
        $this->get('/ranking')->assertNotFound();
        $this->get('/event/'.$this->event->slug.'/ranking')->assertNotFound();

        $this->actingAs($this->operator())->get(route('school.events.show', $this->event))
            ->assertInertia(fn ($p) => $p->where('rows.0.rank', 1));
        $this->actingAs($this->superadmin())->get(route('admin.events.edit', $this->event))
            ->assertInertia(fn ($p) => $p->component('Admin/Events/Edit')->has('rows', 1)->where('rows.0.rank', 1)->has('subjects', 5));
        $csv = $this->get(route('admin.events.export', $this->event))->assertOk()->streamedContent();
        $this->assertStringContainsString('Rina Juara', $csv);
        $this->get(route('admin.events.cards', $this->event))->assertInertia(fn ($p) => $p->component('Participant/Cards'));
    }

    public function test_superadmin_creates_school_with_working_operator_login(): void
    {
        $this->actingAs($this->superadmin())
            ->post(route('admin.schools.store'), [
                'name' => 'SMA Negeri 9', 'npsn' => '20109999', 'city' => 'Bandung',
                'operator_name' => 'Pak Operator', 'operator_email' => 'op9@example.com',
            ])
            ->assertSessionHas('credentials', fn ($c) => $c['email'] === 'op9@example.com' && strlen($c['password']) === 12);

        $password = session('credentials')['password'];
        $operator = User::where('email', 'op9@example.com')->firstOrFail();
        $this->assertTrue($operator->isSchool());
        $this->assertSame('SMA Negeri 9', $operator->managedSchool->name);

        auth()->logout();
        $this->post('/login', ['email' => 'op9@example.com', 'password' => $password])->assertRedirect(route('dashboard', absolute: false));
        $this->get(route('dashboard'))->assertRedirect(route('school.dashboard'));
    }

    public function test_superadmin_manages_events_from_school_page(): void
    {
        $admin = $this->superadmin();
        $tryout = Tryout::firstOrFail();
        $school = School::create(['name' => 'SMA Baru']);

        $this->actingAs($admin)->post(route('admin.events.store', $school), [
            'name' => 'Gelombang 2', 'tryout_id' => $tryout->id,
            'starts_at' => now()->subHour()->toIso8601String(), 'ends_at' => now()->addWeek()->toIso8601String(),
            'quota' => 2, 'proctor_quota' => 1, 'is_active' => true,
        ])->assertSessionHasNoErrors();

        $event = $school->events()->firstOrFail();
        $this->assertMatchesRegularExpression('/^[A-Z2-9]{4}-[A-Z2-9]{4}$/', $event->code);
        $this->assertSame(3, $event->capacity());
        $this->get(route('admin.schools.edit', $school))
            ->assertInertia(fn ($p) => $p->has('events', 1)->where('events.0.capacity', 3)->where('events.0.used', 0));

        $this->assertSame(3, $event->participants()->count());
        auth()->logout();
        $this->join($this->participant($event));
        $this->join($this->participant($event), 'Siti Aminah');

        $this->actingAs($admin);
        $payload = fn (array $o = []) => [
            'name' => 'Gelombang 2', 'tryout_id' => $tryout->id,
            'starts_at' => $event->starts_at->toIso8601String(), 'ends_at' => $event->ends_at->toIso8601String(),
            'quota' => 1, 'proctor_quota' => 0, 'is_active' => true, ...$o,
        ];
        $this->put(route('admin.events.update', $event), $payload())->assertSessionHasErrors('proctor_quota');
        $this->put(route('admin.events.update', $event), $payload(['quota' => 50, 'proctor_quota' => 5]))->assertSessionHasNoErrors();
        $this->assertSame(55, $event->fresh()->capacity());

        // Kode token tetap; tidak ada rute untuk menggantinya.
        $this->post('/admin/event/'.$event->slug.'/kode-baru')->assertNotFound();

        $draft = Tryout::create(['slug' => 'draf', 'title' => 'Draf', 'elective_count' => 2, 'is_published' => true]);
        $this->put(route('admin.events.update', $event), $payload(['quota' => 50, 'tryout_id' => $draft->id]))->assertSessionHasErrors('tryout_id');
        $this->delete(route('admin.events.destroy', $event))->assertSessionHas('error');
        $this->delete(route('admin.tryouts.destroy', $tryout))->assertSessionHas('error');
        $this->delete(route('admin.schools.destroy', $school))->assertSessionHas('error');

        $empty = School::create(['name' => 'SMA Kosong']);
        $this->delete(route('admin.schools.destroy', $empty))->assertRedirect(route('admin.schools.index'));
    }

    public function test_token_input_is_normalized(): void
    {
        $this->assertSame('ABCD-EFGH', Event::normalizeCode(' abcd efgh '));
        $this->assertSame('ABCD-EFGH', Event::normalizeCode('abcdefgh'));
        $this->assertSame('ABCD-EFGH', Event::normalizeCode('ABCD-EFGH'));
        $this->assertSame('ABC-234', Participant::normalizeNumber(' abc 234 '));
    }
}

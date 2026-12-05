// Membuat data uji load test (dijalankan lewat tinker oleh loadtest/seed.sh). Env: LT_N, LT_PASS.
$n = (int) (getenv('LT_N') ?: 600);
$pass = trim(getenv('LT_PASS'));
$hash = Illuminate\Support\Facades\Hash::make($pass);
$school = App\Models\School::firstOrCreate(['name' => 'ZZ LOADTEST (hapus)'], ['city' => 'loadtest']);
$tryout = App\Models\Tryout::where('is_published', true)->orderBy('id')->first();
$event = App\Models\Event::firstOrCreate(['slug' => 'zz-loadtest'], [
  'school_id' => $school->id, 'name' => 'ZZ LOADTEST', 'tryout_id' => $tryout->id,
  'code' => App\Models\Event::generateCode(), 'quota' => 5000, 'proctor_quota' => 0,
  'starts_at' => now()->subHour(), 'ends_at' => now()->addDay(), 'is_active' => true]);
$tryout->load('sections.subject');
$electives = $tryout->sections->filter(fn($s) => ! $s->subject->is_mandatory)->take($tryout->elective_count)->pluck('subject_id')->all();
$svc = app(App\Services\AttemptService::class);
$out = [];
for ($i = 1; $i <= $n; $i++) {
  $u = App\Models\User::where('email', "lt{$i}@loadtest.invalid")->first();
  if (! $u) { $u = new App\Models\User(['name' => "LT {$i}", 'email' => "lt{$i}@loadtest.invalid"]); $u->forceFill(['password' => $hash, 'role' => 'student', 'email_verified_at' => now()])->save(); }
  $a = $svc->start($u, $event, $electives);
  $sec = $a->sections()->orderBy('id')->first();
  if (! $sec->started_at) $svc->beginSection($sec);
  $q = $sec->tryoutSection->questions()->with('options')->get()->map(fn($q) => [$q->id, $q->options->pluck('id')->all()])->all();
  $out[] = ['email' => $u->email, 'attempt' => $a->id, 'section' => $sec->id, 'questions' => $q];
}
file_put_contents(getenv('LT_OUT') ?: '/tmp/lt.json', json_encode(['event' => $event->slug, 'code' => $event->code, 'users' => $out]));
echo "seeded ".count($out)."\n";

<?php

namespace App\Providers;

use App\Http\Middleware\EnsureParticipant;
use App\Models\Participant;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        // Di balik tunnel (mis. Cloudflare Tunnel) TLS berhenti di edge dan origin menerima HTTP.
        // Jika APP_URL https, paksa semua URL yang dibuat Laravel memakai https.
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        // Siswa tidak login: batas dihitung per peserta, bukan per IP, karena satu sekolah
        // (dan semua trafik lewat tunnel) bisa tampil dengan IP yang sama.
        $participant = fn (Request $r) => 'p:'.($r->session()->get(EnsureParticipant::SESSION_KEY) ?? $r->ip());

        RateLimiter::for('participant-entry', fn (Request $r) => [
            // Menebak nomor peserta: 10x per nomor, dan batas longgar per IP untuk satu sekolah.
            Limit::perMinute(10)->by('n:'.Participant::normalizeNumber((string) $r->input('number'))),
            Limit::perMinute(600)->by('ip:'.$r->ip()),
        ]);
        RateLimiter::for('participant-token', fn (Request $r) => Limit::perMinute(10)->by($participant($r)));
        RateLimiter::for('participant-answers', fn (Request $r) => Limit::perMinute(240)->by($participant($r)));
    }
}

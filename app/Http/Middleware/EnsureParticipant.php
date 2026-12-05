<?php

namespace App\Http\Middleware;

use App\Models\Participant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Halaman ujian siswa: wajib sudah masuk dengan nomor peserta (disimpan di session). */
class EnsureParticipant
{
    public const SESSION_KEY = 'participant_id';

    public function handle(Request $request, Closure $next): Response
    {
        $participant = Participant::with('event')->find($request->session()->get(self::SESSION_KEY));

        if (! $participant) {
            $request->session()->forget(self::SESSION_KEY);

            return $request->expectsJson()
                ? response()->json(['message' => 'Sesi peserta berakhir. Masuk lagi dengan nomor peserta.'], 401)
                : redirect()->route('participant.enter')->with('error', 'Masuk dengan nama dan nomor peserta terlebih dahulu.');
        }

        $request->attributes->set('participant', $participant);

        return $next($request);
    }
}

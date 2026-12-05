<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Pemakaian: ->middleware('role:superadmin') atau 'role:student,superadmin'. */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if ($user && in_array($user->role, $roles, true)) {
            return $next($request);
        }

        // Kunjungan halaman biasa: arahkan ke beranda sesuai peran, bukan halaman error.
        if ($user && $request->isMethod('GET') && ! $request->expectsJson()) {
            return redirect()->route($user->homeRoute());
        }

        abort(403, 'Kamu tidak punya akses ke halaman ini.');
    }
}

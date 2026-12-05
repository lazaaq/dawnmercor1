<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeAdmin extends Command
{
    protected $signature = 'tka:make-admin {email : Email akun yang sudah terdaftar} {--revoke : Kembalikan menjadi siswa}';

    protected $description = 'Jadikan akun sebagai superadmin (atau kembalikan menjadi siswa)';

    public function handle(): int
    {
        $user = User::where('email', $this->argument('email'))->first();

        if (! $user) {
            $this->error('Akun tidak ditemukan. Daftar dulu lewat halaman registrasi.');

            return self::FAILURE;
        }

        $role = $this->option('revoke') ? User::ROLE_STUDENT : User::ROLE_SUPERADMIN;
        $user->forceFill(['role' => $role])->save();

        $this->info("{$user->email} sekarang berperan sebagai {$role}.");

        return self::SUCCESS;
    }
}

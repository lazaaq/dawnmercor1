<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const ROLE_STUDENT = 'student';

    public const ROLE_SCHOOL = 'school';

    public const ROLE_SUPERADMIN = 'superadmin';

    public const ROLES = [self::ROLE_STUDENT, self::ROLE_SCHOOL, self::ROLE_SUPERADMIN];

    /** Sama dengan default kolom DB, agar model baru langsung berperan siswa. */
    protected $attributes = ['role' => self::ROLE_STUDENT];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'school',
        'grade',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(Attempt::class);
    }

    /** Sekolah yang dikelola akun operator (role school). */
    public function managedSchool(): BelongsTo
    {
        return $this->belongsTo(School::class, 'school_id');
    }

    public function isSuperadmin(): bool
    {
        return $this->role === self::ROLE_SUPERADMIN;
    }

    public function isSchool(): bool
    {
        return $this->role === self::ROLE_SCHOOL;
    }

    public function isStudent(): bool
    {
        return $this->role === self::ROLE_STUDENT;
    }

    /** Halaman awal sesuai peran. */
    public function homeRoute(): string
    {
        return match ($this->role) {
            self::ROLE_SUPERADMIN => 'admin.schools.index',
            self::ROLE_SCHOOL => 'school.dashboard',
            default => 'participant.enter',
        };
    }
}

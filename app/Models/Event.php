<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Event tryout milik satu sekolah. Event membawa satu token (code) yang dibacakan pengawas saat ujian dimulai,
 * dan nomor peserta sebanyak kapasitas = kuota siswa + cadangan pengawas.
 */
class Event extends Model
{
    /** Tanpa huruf/angka yang mudah tertukar (O/0, I/1). */
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    protected $fillable = ['school_id', 'slug', 'name', 'description', 'tryout_id', 'code', 'quota', 'proctor_quota', 'starts_at', 'ends_at', 'is_active'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
            'quota' => 'integer',
            'proctor_quota' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function tryout(): BelongsTo
    {
        return $this->belongsTo(Tryout::class);
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(Attempt::class);
    }

    public function participants(): HasMany
    {
        return $this->hasMany(Participant::class);
    }

    /**
     * Samakan jumlah nomor peserta dengan kapasitas (siswa + pengawas). Kelebihan nomor hanya dihapus
     * dari yang belum pernah dipakai; nomor yang sudah dipakai tidak pernah dihapus.
     */
    public function syncParticipants(): void
    {
        $have = $this->participants()->count();
        $need = $this->capacity();

        if ($have < $need) {
            Participant::issue($this, $need - $have);
        } elseif ($have > $need) {
            $ids = $this->participants()->whereNull('entered_at')->doesntHave('attempt')
                ->latest('id')->limit($have - $need)->pluck('id');
            Participant::whereIn('id', $ids)->delete();
        }
    }

    /** Jumlah maksimum akun yang boleh memakai token: siswa + pengawas. */
    public function capacity(): int
    {
        return $this->quota + $this->proctor_quota;
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->where('is_active', true)->where('starts_at', '<=', now())->where('ends_at', '>=', now());
    }

    public function isOpen(): bool
    {
        return $this->is_active && $this->starts_at->isPast() && $this->ends_at->isFuture();
    }

    /** upcoming | open | ended | inactive */
    public function status(): string
    {
        return match (true) {
            ! $this->is_active => 'inactive',
            $this->starts_at->isFuture() => 'upcoming',
            $this->ends_at->isPast() => 'ended',
            default => 'open',
        };
    }

    public function isLocked(): bool
    {
        return $this->attempts()->exists();
    }

    public static function generateCode(): string
    {
        do {
            $raw = '';
            for ($i = 0; $i < 8; $i++) {
                $raw .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
            }
            $code = substr($raw, 0, 4).'-'.substr($raw, 4);
        } while (static::where('code', $code)->exists());

        return $code;
    }

    /** Samakan format input siswa: "abcd efgh" / "ABCDEFGH" -> "ABCD-EFGH". */
    public static function normalizeCode(string $input): string
    {
        $raw = preg_replace('/[^A-Z0-9]/', '', strtoupper($input));

        return strlen($raw) === 8 ? substr($raw, 0, 4).'-'.substr($raw, 4) : $raw;
    }
}

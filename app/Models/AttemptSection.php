<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AttemptSection extends Model
{
    protected $fillable = [
        'attempt_id', 'tryout_section_id', 'sort', 'started_at', 'deadline_at', 'finished_at',
        'correct', 'wrong', 'blank', 'score',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'started_at' => 'datetime',
            'deadline_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    public function attempt(): BelongsTo
    {
        return $this->belongsTo(Attempt::class);
    }

    public function tryoutSection(): BelongsTo
    {
        return $this->belongsTo(TryoutSection::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(AttemptAnswer::class);
    }

    /** Batas waktu sudah lewat (dengan toleransi jaringan 5 detik). */
    public function isExpired(): bool
    {
        return $this->deadline_at !== null && now()->greaterThan($this->deadline_at->copy()->addSeconds(5));
    }

    public function secondsLeft(): int
    {
        return $this->deadline_at ? max(0, now()->diffInSeconds($this->deadline_at, false)) : 0;
    }
}

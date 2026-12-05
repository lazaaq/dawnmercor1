<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Attempt extends Model
{
    public const IN_PROGRESS = 'in_progress';

    public const FINISHED = 'finished';

    protected $fillable = ['user_id', 'participant_id', 'tryout_id', 'event_id', 'status', 'score', 'started_at', 'finished_at'];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function participant(): BelongsTo
    {
        return $this->belongsTo(Participant::class);
    }

    public function tryout(): BelongsTo
    {
        return $this->belongsTo(Tryout::class);
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function sections(): HasMany
    {
        return $this->hasMany(AttemptSection::class)->orderBy('sort');
    }

    public function isFinished(): bool
    {
        return $this->status === self::FINISHED;
    }

    /** Sesi berikutnya yang belum selesai. */
    public function currentSection(): ?AttemptSection
    {
        return $this->sections()->whereNull('finished_at')->orderBy('sort')->first();
    }
}

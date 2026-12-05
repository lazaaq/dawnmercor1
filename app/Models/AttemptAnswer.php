<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttemptAnswer extends Model
{
    protected $fillable = ['attempt_section_id', 'question_id', 'option_ids', 'is_flagged', 'is_correct'];

    protected function casts(): array
    {
        return [
            'option_ids' => 'array',
            'is_flagged' => 'boolean',
            'is_correct' => 'boolean',
        ];
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }
}

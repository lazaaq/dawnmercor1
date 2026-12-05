<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Question extends Model
{
    public const TYPE_SINGLE = 'single';

    public const TYPE_COMPLEX = 'complex';

    protected $fillable = ['tryout_section_id', 'type', 'stimulus', 'body', 'explanation', 'sort'];

    public function section(): BelongsTo
    {
        return $this->belongsTo(TryoutSection::class, 'tryout_section_id');
    }

    public function options(): HasMany
    {
        return $this->hasMany(QuestionOption::class)->orderBy('sort')->orderBy('id');
    }

    /**
     * Jawaban benar jika himpunan opsi yang dipilih sama persis dengan himpunan opsi benar.
     *
     * @param  array<int>  $selected
     */
    public function isCorrect(array $selected): bool
    {
        $correct = $this->options->where('is_correct', true)->pluck('id')->map(fn ($id) => (int) $id)->sort()->values()->all();
        $chosen = collect($selected)->map(fn ($id) => (int) $id)->unique()->sort()->values()->all();

        return $chosen !== [] && $chosen === $correct;
    }
}

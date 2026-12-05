<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tryout extends Model
{
    protected $fillable = ['slug', 'title', 'description', 'elective_count', 'is_published'];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function sections(): HasMany
    {
        return $this->hasMany(TryoutSection::class)->orderBy('sort');
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(Attempt::class);
    }

    /** Paket yang sudah punya peserta tidak boleh diubah strukturnya (tambah/hapus mapel, soal, opsi). */
    public function isLocked(): bool
    {
        return $this->attempts()->exists();
    }
}

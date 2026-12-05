<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class School extends Model
{
    protected $fillable = ['name', 'npsn', 'city'];

    /** Akun operator sekolah. */
    public function operators(): HasMany
    {
        return $this->hasMany(User::class)->where('role', User::ROLE_SCHOOL);
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }

    public function attempts(): HasManyThrough
    {
        return $this->hasManyThrough(Attempt::class, Event::class);
    }
}

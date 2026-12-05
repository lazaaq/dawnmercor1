<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Subject extends Model
{
    protected $fillable = ['code', 'name', 'is_mandatory', 'group', 'description', 'sort'];

    protected function casts(): array
    {
        return ['is_mandatory' => 'boolean'];
    }
}

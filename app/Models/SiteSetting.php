<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value'])]
class SiteSetting extends Model
{
    protected function casts(): array
    {
        return ['value' => 'array'];
    }

    public static function getValue(string $key, array $default = []): array
    {
        return static::where('key', $key)->first()?->value ?? $default;
    }
}

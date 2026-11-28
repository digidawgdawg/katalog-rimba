<?php

namespace App\Models;

use Database\Factories\PlanFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['slug', 'name', 'price', 'original_price', 'duration_years', 'features', 'limits', 'is_active'])]
class Plan extends Model
{
    /** @use HasFactory<PlanFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['price' => 'integer', 'original_price' => 'integer', 'duration_years' => 'integer', 'features' => 'array', 'limits' => 'array', 'is_active' => 'boolean'];
    }
}

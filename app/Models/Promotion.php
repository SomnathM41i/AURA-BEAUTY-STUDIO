<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Promotion extends Model
{
    protected $fillable = [
        'title', 'description', 'discount_percent', 'starts_on', 'ends_on', 'is_active', 'applies_to_all', 'note',
    ];

    protected function casts(): array
    {
        return [
            'starts_on' => 'date',
            'ends_on' => 'date',
            'is_active' => 'boolean',
            'applies_to_all' => 'boolean',
            'discount_percent' => 'integer',
        ];
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class);
    }

    /** Enabled and inside its date window. Expired offers drop out automatically. */
    public function scopeLive(Builder $query): void
    {
        $today = now()->toDateString();
        $query->where('is_active', true)
            ->whereDate('starts_on', '<=', $today)
            ->whereDate('ends_on', '>=', $today);
    }

    public function state(): string
    {
        $today = now()->startOfDay();
        if (! $this->is_active) {
            return 'disabled';
        }
        if ($this->ends_on->lt($today)) {
            return 'expired';
        }
        if ($this->starts_on->gt($today)) {
            return 'scheduled';
        }

        return 'live';
    }
}

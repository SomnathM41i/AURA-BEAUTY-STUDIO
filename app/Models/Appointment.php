<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Appointment extends Model
{
    use HasFactory;

    public const PENDING = 'pending';
    public const CONFIRMED = 'confirmed';
    public const COMPLETED = 'completed';
    public const CANCELLED = 'cancelled';
    public const NO_SHOW = 'no_show';

    public const STATUSES = [self::PENDING, self::CONFIRMED, self::COMPLETED, self::CANCELLED, self::NO_SHOW];

    /** Statuses that occupy a chair and therefore block a time slot. */
    public const BLOCKING = [self::PENDING, self::CONFIRMED];

    protected $fillable = [
        'reference', 'customer_id', 'service_id', 'service_name', 'starts_at', 'ends_at', 'duration_minutes',
        'price_quoted', 'promotion_id', 'discount_percent', 'status', 'source', 'customer_notes', 'internal_notes',
        'confirmed_at', 'completed_at', 'cancelled_at', 'cancellation_reason', 'previous_starts_at', 'follow_up_at',
        'is_demo',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'previous_starts_at' => 'datetime',
            'follow_up_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'is_demo' => 'boolean',
        ];
    }

    public static function generateReference(): string
    {
        do {
            $ref = 'AURA-'.strtoupper(Str::random(6));
            $ref = strtr($ref, ['0' => 'X', 'O' => 'Y', 'I' => 'Z', '1' => 'Q']);
        } while (static::where('reference', $ref)->exists());

        return $ref;
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function promotion(): BelongsTo
    {
        return $this->belongsTo(Promotion::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(MessageLog::class)->latest();
    }

    public function scopeOverlapping(Builder $q, $start, $end): void
    {
        $q->where('starts_at', '<', $end)->where('ends_at', '>', $start);
    }
}

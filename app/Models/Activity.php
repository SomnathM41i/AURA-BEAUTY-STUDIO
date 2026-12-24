<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Activity extends Model
{
    protected $fillable = ['type', 'description', 'customer_id', 'appointment_id', 'user_id'];

    public static function record(string $type, string $description, ?Customer $customer = null, ?Appointment $appointment = null): self
    {
        return static::create([
            'type' => $type,
            'description' => $description,
            'customer_id' => $customer?->id ?? $appointment?->customer_id,
            'appointment_id' => $appointment?->id,
            'user_id' => auth()->id(),
        ]);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

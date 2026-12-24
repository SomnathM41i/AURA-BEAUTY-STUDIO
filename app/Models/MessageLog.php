<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MessageLog extends Model
{
    protected $fillable = [
        'appointment_id', 'customer_id', 'template_key', 'recipient', 'body', 'channel', 'status',
        'due_at', 'sent_at', 'provider_message_id', 'error',
    ];

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'sent_at' => 'datetime'];
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function clickToChatUrl(): string
    {
        return 'https://wa.me/'.$this->recipient.'?text='.rawurlencode($this->body);
    }
}

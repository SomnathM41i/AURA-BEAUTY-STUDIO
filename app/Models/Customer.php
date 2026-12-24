<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Customer extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'phone', 'email', 'notes', 'whatsapp_updates_consent', 'marketing_consent',
        'marketing_consent_at', 'whatsapp_opted_out_at', 'source', 'is_demo',
    ];

    protected function casts(): array
    {
        return [
            'whatsapp_updates_consent' => 'boolean',
            'marketing_consent' => 'boolean',
            'marketing_consent_at' => 'datetime',
            'whatsapp_opted_out_at' => 'datetime',
            'is_demo' => 'boolean',
        ];
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class)->orderByDesc('starts_at');
    }

    public function lastVisit(): HasOne
    {
        return $this->hasOne(Appointment::class)->ofMany(['starts_at' => 'max'], fn ($q) => $q->where('status', Appointment::COMPLETED));
    }

    public function messages(): HasMany
    {
        return $this->hasMany(MessageLog::class)->latest();
    }

    public function canReceiveBookingUpdates(): bool
    {
        return $this->whatsapp_updates_consent && $this->whatsapp_opted_out_at === null;
    }

    public function canReceiveMarketing(): bool
    {
        return $this->marketing_consent && $this->whatsapp_opted_out_at === null;
    }

    public function displayPhone(): string
    {
        $d = $this->phone;
        if (strlen($d) === 12 && str_starts_with($d, '91')) {
            return '+91 '.substr($d, 2, 5).' '.substr($d, 7);
        }

        return '+'.$d;
    }
}

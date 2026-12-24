<?php

namespace App\Support;

use App\Models\Appointment;
use App\Models\Customer;
use App\Models\MessageLog;

/** Shapes models for the admin UI so controllers stay small. */
class Presenters
{
    public static function appointment(Appointment $a, bool $withCustomer = true): array
    {
        return [
            'id' => $a->id,
            'reference' => $a->reference,
            'service_id' => $a->service_id,
            'service_name' => $a->service_name,
            'starts_at' => $a->starts_at->toIso8601String(),
            'ends_at' => $a->ends_at->toIso8601String(),
            'date' => $a->starts_at->toDateString(),
            'time' => $a->starts_at->format('H:i'),
            'duration_minutes' => $a->duration_minutes,
            'price_quoted' => $a->price_quoted,
            'discount_percent' => $a->discount_percent,
            'status' => $a->status,
            'source' => $a->source,
            'customer_notes' => $a->customer_notes,
            'internal_notes' => $a->internal_notes,
            'confirmed_at' => $a->confirmed_at?->toIso8601String(),
            'completed_at' => $a->completed_at?->toIso8601String(),
            'cancelled_at' => $a->cancelled_at?->toIso8601String(),
            'cancellation_reason' => $a->cancellation_reason,
            'previous_starts_at' => $a->previous_starts_at?->toIso8601String(),
            'follow_up_at' => $a->follow_up_at?->toIso8601String(),
            'is_demo' => $a->is_demo,
            'created_at' => $a->created_at?->toIso8601String(),
            'customer' => $withCustomer && $a->relationLoaded('customer') && $a->customer ? self::customerSummary($a->customer) : null,
        ];
    }

    public static function customerSummary(Customer $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'phone' => $c->phone,
            'phone_display' => $c->displayPhone(),
            'email' => $c->email,
            'is_demo' => $c->is_demo,
        ];
    }

    public static function customer(Customer $c): array
    {
        return [
            ...self::customerSummary($c),
            'notes' => $c->notes,
            'whatsapp_updates_consent' => $c->whatsapp_updates_consent,
            'marketing_consent' => $c->marketing_consent,
            'marketing_consent_at' => $c->marketing_consent_at?->toIso8601String(),
            'whatsapp_opted_out_at' => $c->whatsapp_opted_out_at?->toIso8601String(),
            'source' => $c->source,
            'created_at' => $c->created_at?->toIso8601String(),
            'total_visits' => $c->completed_visits_count ?? null,
            'total_bookings' => $c->appointments_count ?? null,
            'last_visit' => $c->relationLoaded('lastVisit') ? $c->lastVisit?->starts_at?->toIso8601String() : null,
        ];
    }

    public static function message(MessageLog $m): array
    {
        return [
            'id' => $m->id,
            'template_key' => $m->template_key,
            'recipient' => $m->recipient,
            'body' => $m->body,
            'channel' => $m->channel,
            'status' => $m->status,
            'error' => $m->error,
            'due_at' => $m->due_at?->toIso8601String(),
            'sent_at' => $m->sent_at?->toIso8601String(),
            'created_at' => $m->created_at?->toIso8601String(),
            'url' => $m->clickToChatUrl(),
            'appointment' => $m->relationLoaded('appointment') && $m->appointment ? ['id' => $m->appointment->id, 'reference' => $m->appointment->reference, 'service_name' => $m->appointment->service_name, 'starts_at' => $m->appointment->starts_at->toIso8601String()] : null,
            'customer' => $m->relationLoaded('customer') && $m->customer ? ['id' => $m->customer->id, 'name' => $m->customer->name] : null,
        ];
    }
}

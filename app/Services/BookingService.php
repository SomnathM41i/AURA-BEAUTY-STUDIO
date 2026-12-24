<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Promotion;
use App\Models\Service;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingService
{
    /** Allowed status changes. Bookings only become confirmed when the salon approves them. */
    public const TRANSITIONS = [
        Appointment::PENDING => [Appointment::CONFIRMED, Appointment::CANCELLED],
        Appointment::CONFIRMED => [Appointment::COMPLETED, Appointment::CANCELLED, Appointment::NO_SHOW],
        Appointment::COMPLETED => [],
        Appointment::CANCELLED => [Appointment::PENDING],
        Appointment::NO_SHOW => [Appointment::COMPLETED],
    ];

    public function __construct(
        private AvailabilityService $availability,
        private SalonSettings $settings,
    ) {}

    /**
     * Create a booking request. Always starts as "pending".
     *
     * @param  array{service_id:int, date:string, time:string, name:string, phone:string, email?:?string, notes?:?string, whatsapp_updates_consent?:bool, marketing_consent?:bool}  $data
     */
    public function request(array $data, string $source = 'website', bool $enforceNotice = true): Appointment
    {
        $service = Service::active()->where('is_bookable', true)->findOrFail($data['service_id']);
        $start = CarbonImmutable::parse($data['date'].' '.$data['time']);

        return Cache::lock('appointments:booking', 10)->block(5, function () use ($data, $service, $start, $source, $enforceNotice) {
            if ($error = $this->availability->check($start, $service->duration_minutes, enforceNotice: $enforceNotice)) {
                throw ValidationException::withMessages(['time' => $error]);
            }

            return DB::transaction(function () use ($data, $service, $start, $source) {
                $customer = $this->upsertCustomer($data, $source);
                $promo = $service->bestPromotion(Promotion::live()->with('services')->get());

                $appointment = Appointment::create([
                    'reference' => Appointment::generateReference(),
                    'customer_id' => $customer->id,
                    'service_id' => $service->id,
                    'service_name' => $service->name,
                    'starts_at' => $start,
                    'ends_at' => $start->addMinutes($service->duration_minutes),
                    'duration_minutes' => $service->duration_minutes,
                    'price_quoted' => $service->price,
                    'promotion_id' => $promo?->id,
                    'discount_percent' => $promo?->discount_percent,
                    'status' => Appointment::PENDING,
                    'source' => $source,
                    'customer_notes' => $data['notes'] ?? null,
                    'is_demo' => (bool) ($data['is_demo'] ?? false),
                ]);

                Activity::record('booking.requested', "{$customer->name} requested {$service->name} for ".$start->format('D j M, g:i A'), $customer, $appointment);

                return $appointment;
            });
        });
    }

    public function upsertCustomer(array $data, string $source = 'website'): Customer
    {
        $phone = PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'Please enter a valid 10-digit Indian mobile number.']);
        }

        $customer = Customer::firstOrNew(['phone' => $phone]);
        $isNew = ! $customer->exists;

        $customer->name = $customer->name ?: $data['name'];
        if (! empty($data['email'])) {
            $customer->email = $data['email'];
        }
        if (! empty($data['whatsapp_updates_consent'])) {
            $customer->whatsapp_updates_consent = true;
            $customer->whatsapp_opted_out_at = null;
        }
        if (! empty($data['marketing_consent']) && ! $customer->marketing_consent) {
            $customer->marketing_consent = true;
            $customer->marketing_consent_at = now();
        }
        if ($isNew) {
            $customer->source = $source;
            $customer->is_demo = (bool) ($data['is_demo'] ?? false);
        }
        $customer->save();

        if ($isNew) {
            Activity::record('customer.created', "New customer {$customer->name} added to CRM", $customer);
        }

        return $customer;
    }

    public function transition(Appointment $appointment, string $to, array $options = []): Appointment
    {
        $from = $appointment->status;
        if (! in_array($to, self::TRANSITIONS[$from] ?? [], true)) {
            throw ValidationException::withMessages(['status' => "A {$from} appointment cannot be marked {$to}."]);
        }

        return Cache::lock('appointments:booking', 10)->block(5, function () use ($appointment, $to, $options) {
            if ($to === Appointment::CONFIRMED || ($to === Appointment::PENDING)) {
                // Never allow overlapping confirmed appointments beyond capacity.
                $statuses = $to === Appointment::CONFIRMED ? [Appointment::CONFIRMED] : Appointment::BLOCKING;
                if ($error = $this->availability->check($appointment->starts_at, $appointment->duration_minutes, $appointment->id, $statuses, enforceNotice: false)) {
                    throw ValidationException::withMessages(['status' => 'Cannot confirm: '.$error]);
                }
            }

            $appointment->status = $to;
            match ($to) {
                Appointment::CONFIRMED => $appointment->confirmed_at = now(),
                Appointment::COMPLETED => $this->markCompleted($appointment, $options),
                Appointment::CANCELLED => [$appointment->cancelled_at = now(), $appointment->cancellation_reason = $options['reason'] ?? null],
                default => null,
            };
            $appointment->save();

            $label = str_replace('_', '-', $to);
            Activity::record("booking.{$to}", "{$appointment->reference} marked {$label} ({$appointment->customer->name}, {$appointment->service_name})", appointment: $appointment);

            return $appointment;
        });
    }

    public function reschedule(Appointment $appointment, string $date, string $time): Appointment
    {
        if (! in_array($appointment->status, Appointment::BLOCKING, true)) {
            throw ValidationException::withMessages(['date' => 'Only pending or confirmed appointments can be rescheduled.']);
        }

        $start = CarbonImmutable::parse($date.' '.$time);

        return Cache::lock('appointments:booking', 10)->block(5, function () use ($appointment, $start) {
            $statuses = $appointment->status === Appointment::CONFIRMED ? [Appointment::CONFIRMED] : Appointment::BLOCKING;
            if ($error = $this->availability->check($start, $appointment->duration_minutes, $appointment->id, $statuses, enforceNotice: false)) {
                throw ValidationException::withMessages(['time' => $error]);
            }

            $old = $appointment->starts_at;
            $appointment->update([
                'previous_starts_at' => $old,
                'starts_at' => $start,
                'ends_at' => $start->addMinutes($appointment->duration_minutes),
            ]);

            Activity::record('booking.rescheduled', "{$appointment->reference} moved from ".$old->format('D j M, g:i A').' to '.$start->format('D j M, g:i A'), appointment: $appointment);

            return $appointment;
        });
    }

    private function markCompleted(Appointment $appointment, array $options): void
    {
        $appointment->completed_at = now();
        $appointment->follow_up_at = isset($options['follow_up_at'])
            ? CarbonImmutable::parse($options['follow_up_at'])
            : now()->addHours((int) $this->settings->get('follow_up_hours_after', 48));
    }
}

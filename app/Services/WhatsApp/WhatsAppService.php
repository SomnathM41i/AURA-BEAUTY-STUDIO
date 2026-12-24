<?php

namespace App\Services\WhatsApp;

use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\MessageLog;
use App\Models\MessageTemplate;
use App\Services\SalonSettings;
use Carbon\CarbonInterface;

class WhatsAppService
{
    /** Template keys and what each one is for. */
    public const TEMPLATES = [
        'customer_booking_request' => 'Customer → salon: booking request (website WhatsApp button)',
        'booking_acknowledgement' => 'Booking request received',
        'booking_confirmation' => 'Appointment confirmed',
        'appointment_reminder' => 'Appointment reminder',
        'appointment_cancellation' => 'Appointment cancelled',
        'appointment_rescheduled' => 'Appointment rescheduled',
        'follow_up' => 'Follow-up after a completed visit',
        'owner_new_booking' => 'Salon alert: new booking request',
        'test_message' => 'Test message',
    ];

    public const PLACEHOLDERS = [
        '{customer_name}', '{first_name}', '{service}', '{date}', '{time}', '{reference}', '{old_date}', '{old_time}',
        '{salon_name}', '{salon_phone}', '{address}', '{maps_url}', '{instagram_url}', '{booking_url}', '{notes}',
    ];

    public function __construct(private SalonSettings $settings) {}

    public function gateway(): WhatsAppGateway
    {
        return match (config('whatsapp.driver')) {
            'cloud_api' => app(CloudApiGateway::class),
            'simulated' => app(SimulatedGateway::class),
            default => app(ClickToChatGateway::class),
        };
    }

    public function template(string $key): ?MessageTemplate
    {
        return MessageTemplate::where('key', $key)->where('is_active', true)->first();
    }

    public function render(string $body, ?Appointment $appointment = null, ?Customer $customer = null, array $extra = []): string
    {
        $customer ??= $appointment?->customer;
        $name = trim((string) $customer?->name);

        $vars = [
            '{customer_name}' => $name,
            '{first_name}' => $name !== '' ? explode(' ', $name)[0] : '',
            '{service}' => $appointment?->service_name ?? '',
            '{date}' => $appointment?->starts_at?->format('l, j F Y') ?? '',
            '{time}' => $appointment?->starts_at?->format('g:i A') ?? '',
            '{reference}' => $appointment?->reference ?? '',
            '{old_date}' => $appointment?->previous_starts_at?->format('l, j F Y') ?? '',
            '{old_time}' => $appointment?->previous_starts_at?->format('g:i A') ?? '',
            '{notes}' => $appointment?->customer_notes ?? '',
            '{salon_name}' => $this->settings->get('salon_name'),
            '{salon_phone}' => $this->settings->get('phone'),
            '{address}' => $this->settings->address(),
            '{maps_url}' => $this->settings->get('google_maps_url') ?: $this->settings->directionsUrl(),
            '{instagram_url}' => $this->settings->get('instagram_url'),
            '{booking_url}' => route('booking.create'),
        ];

        foreach ($extra as $k => $v) {
            $vars['{'.trim($k, '{}').'}'] = (string) $v;
        }

        // Render line by line and drop lines whose placeholders all resolved
        // to nothing (e.g. "Notes: {notes}" when there are no notes).
        $lines = [];
        foreach (preg_split("/\r\n|\n/", $body) as $line) {
            preg_match_all('/\{[a-z_]+\}/', $line, $m);
            if ($m[0] !== [] && collect($m[0])->every(fn ($p) => ($vars[$p] ?? '') === '')) {
                continue;
            }
            $lines[] = strtr($line, $vars);
        }

        return trim(implode("\n", $lines));
    }

    /**
     * Render a template for a customer and hand it to the active gateway.
     * Consent rules are enforced here so no unsolicited messages go out.
     */
    public function prepare(string $key, Appointment $appointment, ?CarbonInterface $dueAt = null, bool $deliverNow = true): MessageLog
    {
        $appointment->loadMissing('customer');
        $customer = $appointment->customer;
        $template = $this->template($key);
        $gateway = $this->gateway();

        $log = new MessageLog([
            'appointment_id' => $appointment->id,
            'customer_id' => $customer->id,
            'template_key' => $key,
            'recipient' => $customer->phone,
            'body' => $template ? $this->render($template->body, $appointment) : '',
            'channel' => $gateway->channel(),
            'status' => 'queued',
            'due_at' => $dueAt,
        ]);

        if ($reason = $this->blockedReason($key, $customer, $template)) {
            $log->status = 'skipped';
            $log->error = $reason;
            $log->save();

            return $log;
        }

        $log->save();

        if ($deliverNow) {
            $gateway->deliver($log);
            Activity::record('whatsapp.'.$log->status, self::TEMPLATES[$key].' message '.$log->status.' for '.$customer->name, $customer, $appointment);
        }

        return $log->fresh(['customer', 'appointment']);
    }

    public function blockedReason(string $key, Customer $customer, ?MessageTemplate $template): ?string
    {
        if (! $template) {
            return 'Template is missing or disabled.';
        }
        if ($customer->whatsapp_opted_out_at) {
            return 'Customer has opted out of WhatsApp messages.';
        }
        if ($template->category === 'marketing' && ! $customer->marketing_consent) {
            return 'Customer has not opted in to offers and follow-ups.';
        }
        // Reminders and follow-ups are proactive: require the explicit opt-in given at booking.
        if (in_array($key, ['appointment_reminder', 'follow_up'], true) && ! $customer->whatsapp_updates_consent) {
            return 'Customer did not opt in to WhatsApp updates and reminders.';
        }

        return null;
    }

    /**
     * Alert the salon's own WhatsApp about a new request. Only meaningful with
     * an API driver; in click-to-chat mode staff see the pending badge instead.
     */
    public function notifyOwner(Appointment $appointment): ?MessageLog
    {
        if (config('whatsapp.driver') === 'click_to_chat' || ! $this->settings->get('notify_owner_on_new_booking')) {
            return null;
        }
        $template = $this->template('owner_new_booking');
        if (! $template) {
            return null;
        }

        $log = MessageLog::create([
            'appointment_id' => $appointment->id,
            'template_key' => 'owner_new_booking',
            'recipient' => $this->settings->get('whatsapp_number'),
            'body' => $this->render($template->body, $appointment, extra: ['customer_phone' => $appointment->customer->displayPhone()]),
            'channel' => $this->gateway()->channel(),
            'status' => 'queued',
        ]);

        return $this->gateway()->deliver($log);
    }

    /** Pre-filled click-to-chat link a customer uses to message the salon. */
    public function customerToSalonLink(array $fields = []): string
    {
        $template = $this->template('customer_booking_request');
        $body = $template?->body ?? "Hello {salon_name},\n\nI would like to book an appointment.";
        $text = $this->render($body, extra: [
            'customer_name' => $fields['name'] ?? '',
            'service' => $fields['service'] ?? '',
            'date' => $fields['date'] ?? '',
            'time' => $fields['time'] ?? '',
        ]);

        if (! empty($fields['reference'])) {
            $text .= "\n\nBooking reference: {$fields['reference']}";
        }

        return 'https://wa.me/'.$this->settings->get('whatsapp_number').'?text='.rawurlencode($text);
    }

    /** Safe connection summary for the admin UI. Never includes secrets. */
    public function connectionStatus(): array
    {
        $cfg = config('whatsapp.cloud_api');
        $cloud = app(CloudApiGateway::class);
        $mask = fn (?string $v) => $v ? str_repeat('•', max(0, strlen($v) - 4)).substr($v, -4) : null;

        return [
            'driver' => config('whatsapp.driver'),
            'driver_label' => match (config('whatsapp.driver')) {
                'cloud_api' => 'WhatsApp Business Cloud API',
                'simulated' => 'Simulated (demo, nothing is sent)',
                default => 'Click-to-chat (staff send from WhatsApp)',
            },
            'cloud_api' => [
                'configured' => $cloud->isConfigured(),
                'api_version' => $cfg['api_version'],
                'phone_number_id' => $mask($cfg['phone_number_id']),
                'business_account_id' => $mask($cfg['business_account_id']),
                'access_token_set' => filled($cfg['access_token']),
                'webhook_verify_token_set' => filled($cfg['webhook_verify_token']),
            ],
        ];
    }
}

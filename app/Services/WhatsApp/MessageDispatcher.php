<?php

namespace App\Services\WhatsApp;

use App\Models\Appointment;
use App\Models\MessageLog;
use App\Services\SalonSettings;
use Carbon\CarbonImmutable;

/**
 * Finds reminders and follow-ups that have become due and queues them.
 * Run by the scheduler (salon:dispatch-messages) or the "Run now" button.
 * With click-to-chat, due messages wait in the admin outbox for one-tap
 * sending; with the Cloud API they are delivered immediately.
 */
class MessageDispatcher
{
    public function __construct(private WhatsAppService $whatsapp, private SalonSettings $settings) {}

    /** @return array{reminders: int, follow_ups: int} */
    public function run(): array
    {
        $now = CarbonImmutable::now();
        $autoDeliver = config('whatsapp.driver') !== 'click_to_chat';
        $counts = ['reminders' => 0, 'follow_ups' => 0];

        $hoursList = collect((array) $this->settings->get('reminder_hours_before', []))->map(fn ($h) => (int) $h)->filter()->sortDesc();
        $maxHours = $hoursList->max() ?? 0;

        if ($maxHours > 0) {
            $upcoming = Appointment::with('customer')
                ->where('status', Appointment::CONFIRMED)
                ->where('starts_at', '>', $now)
                ->where('starts_at', '<=', $now->addHours($maxHours))
                ->get();

            foreach ($upcoming as $appointment) {
                // Only send the closest due reminder, never a burst of several at once.
                $due = $hoursList->map(fn ($h) => $appointment->starts_at->copy()->subHours($h))->filter(fn ($d) => $d->lte($now))->sortDesc()->first();
                if (! $due || $appointment->confirmed_at?->gt($due)) {
                    continue; // confirmed after this reminder point: the confirmation message covers it
                }
                if (MessageLog::where('appointment_id', $appointment->id)->where('template_key', 'appointment_reminder')->where('due_at', $due)->exists()) {
                    continue;
                }
                $this->whatsapp->prepare('appointment_reminder', $appointment, $due, $autoDeliver);
                $counts['reminders']++;
            }
        }

        $followUps = Appointment::with('customer')
            ->where('status', Appointment::COMPLETED)
            ->whereNotNull('follow_up_at')
            ->where('follow_up_at', '<=', $now)
            ->whereDoesntHave('messages', fn ($q) => $q->where('template_key', 'follow_up'))
            ->get();

        foreach ($followUps as $appointment) {
            $this->whatsapp->prepare('follow_up', $appointment, $appointment->follow_up_at, $autoDeliver);
            $counts['follow_ups']++;
        }

        return $counts;
    }
}

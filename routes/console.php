<?php

use App\Services\WhatsApp\MessageDispatcher;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('salon:dispatch-messages', function (MessageDispatcher $dispatcher) {
    $counts = $dispatcher->run();
    $this->info("Queued {$counts['reminders']} reminder(s) and {$counts['follow_ups']} follow-up(s).");
})->purpose('Queue or send due WhatsApp appointment reminders and follow-ups');

Schedule::command('salon:dispatch-messages')->everyFiveMinutes()->withoutOverlapping();

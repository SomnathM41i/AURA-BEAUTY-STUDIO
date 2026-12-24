<?php

namespace App\Services\WhatsApp;

use App\Models\MessageLog;

/** Demo mode: messages are logged as "simulated". Nothing leaves the server. */
class SimulatedGateway implements WhatsAppGateway
{
    public function channel(): string
    {
        return 'simulated';
    }

    public function deliver(MessageLog $log): MessageLog
    {
        $log->update(['status' => 'simulated', 'sent_at' => now(), 'provider_message_id' => 'sim_'.$log->id]);

        return $log;
    }

    public function isConfigured(): bool
    {
        return true;
    }
}

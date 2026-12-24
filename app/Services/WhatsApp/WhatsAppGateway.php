<?php

namespace App\Services\WhatsApp;

use App\Models\MessageLog;

interface WhatsAppGateway
{
    /** Channel name stored on message logs. */
    public function channel(): string;

    /** Deliver (or prepare) a message and update the log's status. */
    public function deliver(MessageLog $log): MessageLog;

    /** Is the gateway fully configured? */
    public function isConfigured(): bool;
}

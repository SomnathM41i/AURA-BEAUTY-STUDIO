<?php

namespace App\Services\WhatsApp;

use App\Models\MessageLog;

/**
 * Default, credential-free mode. The message is rendered and saved, and a
 * wa.me link is produced. A team member opens it and presses send in
 * WhatsApp, so nothing is ever sent without a person in the loop.
 */
class ClickToChatGateway implements WhatsAppGateway
{
    public function channel(): string
    {
        return 'click_to_chat';
    }

    public function deliver(MessageLog $log): MessageLog
    {
        $log->update(['status' => 'prepared']);

        return $log;
    }

    public function isConfigured(): bool
    {
        return true;
    }
}

<?php

namespace App\Services\WhatsApp;

use App\Models\MessageLog;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * WhatsApp Business Cloud API (Meta).
 *
 * Integration-ready: it needs a verified WhatsApp Business number, a
 * permanent access token and approved message templates. Business-initiated
 * messages outside the 24-hour customer service window must use approved
 * templates: map each MessageTemplate key to an approved template name before
 * going live. Credentials are read from .env only.
 */
class CloudApiGateway implements WhatsAppGateway
{
    public function channel(): string
    {
        return 'cloud_api';
    }

    public function isConfigured(): bool
    {
        return filled(config('whatsapp.cloud_api.phone_number_id')) && filled(config('whatsapp.cloud_api.access_token'));
    }

    public function deliver(MessageLog $log): MessageLog
    {
        if (! $this->isConfigured()) {
            $log->update(['status' => 'failed', 'error' => 'Cloud API credentials are not configured.']);

            return $log;
        }

        $cfg = config('whatsapp.cloud_api');
        $url = rtrim($cfg['base_url'], '/')."/{$cfg['api_version']}/{$cfg['phone_number_id']}/messages";

        try {
            $response = Http::withToken($cfg['access_token'])->timeout(15)->post($url, [
                'messaging_product' => 'whatsapp',
                'to' => $log->recipient,
                'type' => 'text',
                'text' => ['preview_url' => true, 'body' => $log->body],
            ]);

            if ($response->successful()) {
                $log->update([
                    'status' => 'sent',
                    'sent_at' => now(),
                    'provider_message_id' => $response->json('messages.0.id'),
                ]);
            } else {
                $log->update(['status' => 'failed', 'error' => mb_substr((string) $response->json('error.message', 'HTTP '.$response->status()), 0, 250)]);
            }
        } catch (Throwable $e) {
            $log->update(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 250)]);
        }

        return $log;
    }
}

<?php

/*
|--------------------------------------------------------------------------
| WhatsApp integration
|--------------------------------------------------------------------------
|
| driver:
|   click_to_chat  (default) – messages are rendered from templates and opened
|                  as a wa.me link. A salon team member presses "send" in
|                  WhatsApp. Nothing is sent automatically.
|   simulated      – messages are logged as "simulated" for demos. Nothing
|                  leaves the server.
|   cloud_api      – WhatsApp Business Cloud API (Meta). Requires a verified
|                  business number, approved message templates and the
|                  credentials below. Secrets live ONLY in .env and are never
|                  sent to the browser.
|
*/

return [
    'driver' => env('WHATSAPP_DRIVER', 'click_to_chat'),

    'cloud_api' => [
        'base_url' => env('WHATSAPP_CLOUD_BASE_URL', 'https://graph.facebook.com'),
        'api_version' => env('WHATSAPP_CLOUD_API_VERSION', 'v21.0'),
        'phone_number_id' => env('WHATSAPP_CLOUD_PHONE_NUMBER_ID'),
        'business_account_id' => env('WHATSAPP_CLOUD_BUSINESS_ACCOUNT_ID'),
        'access_token' => env('WHATSAPP_CLOUD_ACCESS_TOKEN'),
        'webhook_verify_token' => env('WHATSAPP_CLOUD_WEBHOOK_VERIFY_TOKEN'),
        'app_secret' => env('WHATSAPP_CLOUD_APP_SECRET'),
    ],
];

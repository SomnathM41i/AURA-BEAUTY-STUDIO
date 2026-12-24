<?php

/*
|--------------------------------------------------------------------------
| Salon defaults
|--------------------------------------------------------------------------
|
| These are the first-run values for the editable business settings. Once
| the owner saves the Settings screen, values are read from the `settings`
| table instead. Items marked "verified: false" are awaiting confirmation
| from the owner and are presented carefully on the public site.
|
*/

return [
    'demo_mode' => env('SALON_DEMO_MODE', true),

    'defaults' => [
        'salon_name' => 'AURA BEAUTY STUDIO',
        'tagline' => 'Your Beauty, Our Passion',
        'short_intro' => 'A beauty studio in Koregaon Park, Pune, for hair, skin, nails and makeup.',
        'logo_path' => '/images/ig/logo-profile.jpg',

        // Source: Instagram post captions (Dec 2026). Subject to owner verification.
        'phone' => '+91 75585 70768',
        'whatsapp_number' => '917558570768',
        'email' => null,

        'address_line_1' => 'Zeenath Housing Society, A Lane',
        'address_line_2' => 'Koregaon Park, German Bakery Road',
        'city' => 'Pune',
        'state' => 'Maharashtra',
        'postcode' => '411001',

        'instagram_handle' => 'aurabeautystudio_07',
        'instagram_url' => 'https://www.instagram.com/aurabeautystudio_07/',
        // The link in the Instagram bio. It opens Google with the salon's listing.
        'google_maps_url' => 'https://share.google/TUmOHS8hn8JCN3mEl',
        'map_query' => 'Zeenath Housing Society, A Lane, Koregaon Park, Pune 411001',
        // Exact position supplied by the owner (Street View on A Lane). When set,
        // the map pin and directions use these coordinates instead of the search text.
        'map_lat' => '18.54083441654822',
        'map_lng' => '73.88759491870888',
        'street_view_embed_url' => 'https://www.google.com/maps/embed?pb=!3m2!1sen!2sin!4v1798102807542!5m2!1sen!2sin!6m8!1m7!1szFSfnO-6cAGWgkYZWOe04w!2m2!1d18.54083441654822!2d73.88759491870888!3f264.58807091877225!4f13.341389062088268!5f0.7820865974627469',

        // Opening hours have NOT been verified. They drive the slot generator
        // but the public site says "to be confirmed" until hours_verified=true.
        'hours_verified' => false,
        'opening_hours' => [
            'mon' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'tue' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'wed' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'thu' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'fri' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'sat' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
            'sun' => ['open' => '10:00', 'close' => '20:00', 'closed' => false],
        ],
        'closed_dates' => [],

        'slot_interval_minutes' => 30,
        'capacity' => 2, // appointments that can run at the same time
        'min_notice_minutes' => 60,
        'max_advance_days' => 45,

        'booking_policy' => "Online bookings are requests until the salon confirms them on WhatsApp or by phone.\nPlease arrive 5–10 minutes before your appointment.\nTo cancel or reschedule, message us on WhatsApp as early as possible.",

        // WhatsApp automation
        'reminder_hours_before' => [24, 2],
        'follow_up_hours_after' => 48,
        'notify_owner_on_new_booking' => true,

        // Verified testimonials only. Each entry: author, text, source, permission (bool).
        'testimonials' => [],
    ],
];

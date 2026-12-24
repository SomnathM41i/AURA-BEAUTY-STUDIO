<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Services\PhoneNumber;
use App\Services\SalonSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BusinessSettingsController extends Controller
{
    private const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

    public function __construct(private SalonSettings $settings) {}

    public function edit(): Response
    {
        return Inertia::render('admin/settings/business', [
            'settings' => collect($this->settings->all())->except(['reminder_hours_before', 'follow_up_hours_after', 'notify_owner_on_new_booking']),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'salon_name' => ['required', 'string', 'max:80'],
            'tagline' => ['nullable', 'string', 'max:120'],
            'short_intro' => ['nullable', 'string', 'max:400'],
            'phone' => ['required', 'string', 'max:20'],
            'whatsapp_number' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:120'],
            'address_line_1' => ['required', 'string', 'max:120'],
            'address_line_2' => ['nullable', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:60'],
            'state' => ['required', 'string', 'max:60'],
            'postcode' => ['required', 'string', 'max:10'],
            'instagram_handle' => ['nullable', 'string', 'max:60'],
            'instagram_url' => ['nullable', 'url', 'max:200'],
            'google_maps_url' => ['nullable', 'url', 'max:300'],
            'map_query' => ['required', 'string', 'max:200'],
            'map_lat' => ['nullable', 'numeric', 'between:-90,90', 'required_with:map_lng'],
            'map_lng' => ['nullable', 'numeric', 'between:-180,180', 'required_with:map_lat'],
            'street_view_embed_url' => ['nullable', 'url', 'max:1000', 'starts_with:https://www.google.com/maps/embed'],
            'hours_verified' => ['boolean'],
            'opening_hours' => ['required', 'array'],
            'opening_hours.*.open' => ['required', 'date_format:H:i'],
            'opening_hours.*.close' => ['required', 'date_format:H:i'],
            'opening_hours.*.closed' => ['boolean'],
            'closed_dates' => ['array'],
            'closed_dates.*' => ['date_format:Y-m-d'],
            'slot_interval_minutes' => ['required', 'integer', 'in:10,15,20,30,45,60'],
            'capacity' => ['required', 'integer', 'min:1', 'max:20'],
            'min_notice_minutes' => ['required', 'integer', 'min:0', 'max:2880'],
            'max_advance_days' => ['required', 'integer', 'min:1', 'max:180'],
            'booking_policy' => ['nullable', 'string', 'max:2000'],
            'testimonials' => ['array'],
            'testimonials.*.author' => ['required', 'string', 'max:60'],
            'testimonials.*.text' => ['required', 'string', 'max:600'],
            'testimonials.*.source' => ['nullable', 'string', 'max:120'],
            'testimonials.*.permission' => ['boolean'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $wa = PhoneNumber::normalize($data['whatsapp_number']);
        if (! $wa) {
            throw ValidationException::withMessages(['whatsapp_number' => 'Enter a valid Indian WhatsApp number.']);
        }
        $data['whatsapp_number'] = $wa;

        foreach (self::DAYS as $day) {
            $h = $data['opening_hours'][$day] ?? ['open' => '10:00', 'close' => '20:00', 'closed' => true];
            if (! ($h['closed'] ?? false) && $h['close'] <= $h['open']) {
                throw ValidationException::withMessages(["opening_hours.{$day}.close" => 'Closing time must be after opening time.']);
            }
            $data['opening_hours'][$day] = ['open' => $h['open'], 'close' => $h['close'], 'closed' => (bool) ($h['closed'] ?? false)];
        }
        $data['opening_hours'] = array_intersect_key($data['opening_hours'], array_flip(self::DAYS));
        $data['closed_dates'] = array_values(array_unique($data['closed_dates'] ?? []));
        // Multipart forms send booleans as "1"/"0": store real booleans.
        $data['hours_verified'] = $request->boolean('hours_verified');
        $data['testimonials'] = array_values(array_map(fn ($t) => [
            'author' => $t['author'],
            'text' => $t['text'],
            'source' => $t['source'] ?? null,
            'permission' => filter_var($t['permission'] ?? false, FILTER_VALIDATE_BOOLEAN),
        ], $data['testimonials'] ?? []));
        foreach (['slot_interval_minutes', 'capacity', 'min_notice_minutes', 'max_advance_days'] as $k) {
            $data[$k] = (int) $data[$k];
        }

        if ($request->hasFile('logo')) {
            $data['logo_path'] = Storage::disk('uploads')->url($request->file('logo')->store('brand', 'uploads'));
        }
        unset($data['logo']);

        $this->settings->set($data);
        Activity::record('settings.updated', 'Business settings updated');

        return back()->with('success', 'Settings saved.');
    }
}

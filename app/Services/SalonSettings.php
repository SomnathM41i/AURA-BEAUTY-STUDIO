<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Schema;

/**
 * Editable business settings. Defaults come from config/salon.php and are
 * overridden by rows in the `settings` table.
 */
class SalonSettings
{
    private ?array $cache = null;

    public function all(): array
    {
        if ($this->cache !== null) {
            return $this->cache;
        }

        $values = config('salon.defaults');

        if (Schema::hasTable('settings')) {
            foreach (Setting::all() as $row) {
                $values[$row->key] = $row->value;
            }
        }

        return $this->cache = $values;
    }

    public function get(string $key, mixed $default = null): mixed
    {
        return $this->all()[$key] ?? $default;
    }

    public function set(array $values): void
    {
        foreach ($values as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => $value]);
        }
        $this->cache = null;
    }

    public function address(): string
    {
        return collect([
            $this->get('address_line_1'),
            $this->get('address_line_2'),
            trim($this->get('city').', '.$this->get('state').' '.$this->get('postcode')),
        ])->filter()->implode(', ');
    }

    /** "lat,lng" when exact coordinates are set, otherwise null. */
    public function coordinates(): ?string
    {
        $lat = $this->get('map_lat');
        $lng = $this->get('map_lng');

        return is_numeric($lat) && is_numeric($lng) ? ((float) $lat).','.((float) $lng) : null;
    }

    public function directionsUrl(): string
    {
        if ($coords = $this->coordinates()) {
            return 'https://www.google.com/maps/dir/?api=1&destination='.$coords;
        }

        return 'https://www.google.com/maps/dir/?api=1&destination='.rawurlencode($this->get('salon_name').', '.$this->get('map_query'));
    }

    /** Only the fields that are safe to send to every visitor. */
    public function publicProfile(): array
    {
        $s = $this->all();

        return [
            'salon_name' => $s['salon_name'],
            'tagline' => $s['tagline'],
            'short_intro' => $s['short_intro'],
            'logo' => $s['logo_path'],
            'phone' => $s['phone'],
            'phone_href' => 'tel:+'.preg_replace('/\D/', '', $s['phone']),
            'whatsapp_number' => $s['whatsapp_number'],
            'email' => $s['email'],
            'address_lines' => array_values(array_filter([$s['address_line_1'], $s['address_line_2'], trim($s['city'].', '.$s['state'].' – '.$s['postcode'])])),
            'address' => $this->address(),
            'instagram_handle' => $s['instagram_handle'],
            'instagram_url' => $s['instagram_url'],
            'google_maps_url' => $s['google_maps_url'],
            'directions_url' => $this->directionsUrl(),
            'map_embed_url' => 'https://maps.google.com/maps?q='.rawurlencode($this->coordinates() ?? $s['map_query']).'&z=17&output=embed',
            'street_view_embed_url' => $s['street_view_embed_url'] ?? null,
            'hours_verified' => (bool) $s['hours_verified'],
            'opening_hours' => $s['opening_hours'],
            'booking_policy' => $s['booking_policy'],
            'demo_mode' => (bool) config('salon.demo_mode'),
        ];
    }
}

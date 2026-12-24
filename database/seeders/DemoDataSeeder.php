<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\MessageLog;
use App\Models\Service;
use App\Services\WhatsApp\WhatsAppService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Clearly labelled SAMPLE customers and appointments for the demo.
 * Every record has is_demo = true and a "(Demo)" name suffix. Phone numbers
 * use the 90000 xxxxx range and are never messaged automatically.
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $people = [
            ['Ananya Kulkarni (Demo)', '9000000101', 'ananya.demo@example.com', true, true, 'Prefers evening slots.'],
            ['Riya Deshpande (Demo)', '9000000102', null, true, false, null],
            ['Meera Iyer (Demo)', '9000000103', 'meera.demo@example.com', true, true, 'Sensitive scalp: patch test before colour.'],
            ['Sana Shaikh (Demo)', '9000000104', null, true, false, null],
            ['Kavya Joshi (Demo)', '9000000105', 'kavya.demo@example.com', false, false, null],
            ['Ishita Patil (Demo)', '9000000106', null, true, true, 'Regular nail client.'],
            ['Neha Gupta (Demo)', '9000000107', null, true, false, null],
            ['Tanvi Rao (Demo)', '9000000108', 'tanvi.demo@example.com', true, false, null],
        ];

        $customers = [];
        foreach ($people as $n => [$name, $phone, $email, $updates, $marketing, $notes]) {
            $customers[] = Customer::updateOrCreate(['phone' => '91'.$phone], [
                'name' => $name,
                'email' => $email,
                'notes' => $notes,
                'whatsapp_updates_consent' => $updates,
                'marketing_consent' => $marketing,
                'marketing_consent_at' => $marketing ? now()->subDays(20 - $n) : null,
                'source' => $n % 3 === 0 ? 'instagram' : 'website',
                'is_demo' => true,
                'created_at' => now()->subDays(30 - $n * 2),
            ]);
        }

        $svc = Service::pluck('id', 'slug');
        $today = CarbonImmutable::today();

        // [customer index, service slug, day offset, time, status, source]
        $plan = [
            [0, 'hair-botox', -6, '11:00', 'completed', 'website'],
            [1, 'nail-art-extensions', -5, '15:00', 'completed', 'instagram'],
            [2, 'global-hair-colour-highlights', -4, '12:00', 'completed', 'website'],
            [5, 'nail-art-extensions', -3, '17:00', 'completed', 'website'],
            [3, 'haircut-styling', -3, '11:30', 'no_show', 'phone'],
            [4, 'blow-dry-blowout', -2, '16:00', 'cancelled', 'website'],
            [6, 'permanent-hair-spa', -1, '13:00', 'completed', 'website'],
            [0, 'haircut-styling', 0, '18:00', 'confirmed', 'website'],
            [7, 'hair-botox', 0, '14:00', 'confirmed', 'instagram'],
            [1, 'blow-dry-blowout', 1, '11:00', 'pending', 'website'],
            [5, 'nail-art-extensions', 1, '16:30', 'confirmed', 'website'],
            [2, 'permanent-hair-spa', 2, '12:00', 'pending', 'website'],
            [3, 'global-hair-colour-highlights', 3, '11:00', 'confirmed', 'phone'],
            [6, 'haircut-styling', 4, '17:00', 'pending', 'website'],
            [4, 'facial', 6, '15:00', 'pending', 'website'],
        ];

        $whatsapp = app(WhatsAppService::class);

        foreach ($plan as $n => [$ci, $slug, $offset, $time, $status, $source]) {
            $service = Service::find($svc[$slug]);
            $start = $today->addDays($offset)->setTimeFromTimeString($time);
            $created = $start->subDays(3)->min(now()->subHours(2));

            $a = Appointment::create([
                'reference' => Appointment::generateReference(),
                'customer_id' => $customers[$ci]->id,
                'service_id' => $service->id,
                'service_name' => $service->name,
                'starts_at' => $start,
                'ends_at' => $start->addMinutes($service->duration_minutes),
                'duration_minutes' => $service->duration_minutes,
                'price_quoted' => $service->price,
                'status' => $status,
                'source' => $source,
                'customer_notes' => $n === 9 ? 'Is parking available nearby?' : null,
                'internal_notes' => $n === 2 ? 'Patch test done 2 days before. (Demo note)' : null,
                'confirmed_at' => in_array($status, ['confirmed', 'completed', 'no_show']) ? $created->addHours(1) : null,
                'completed_at' => $status === 'completed' ? $start->addMinutes($service->duration_minutes) : null,
                'cancelled_at' => $status === 'cancelled' ? $created->addDay() : null,
                'cancellation_reason' => $status === 'cancelled' ? 'Customer requested (demo)' : null,
                'follow_up_at' => $status === 'completed' ? $start->addHours(48) : null,
                'is_demo' => true,
                'created_at' => $created,
                'updated_at' => $created,
            ]);
            $a->setRelation('customer', $customers[$ci]);

            Activity::create(['type' => 'booking.requested', 'description' => "{$customers[$ci]->name} requested {$service->name} for ".$start->format('D j M, g:i A'), 'customer_id' => $customers[$ci]->id, 'appointment_id' => $a->id, 'created_at' => $created, 'updated_at' => $created]);
            if ($a->confirmed_at) {
                Activity::create(['type' => 'booking.confirmed', 'description' => "{$a->reference} marked confirmed ({$customers[$ci]->name}, {$service->name})", 'customer_id' => $customers[$ci]->id, 'appointment_id' => $a->id, 'created_at' => $a->confirmed_at, 'updated_at' => $a->confirmed_at]);
                $tpl = $whatsapp->template('booking_confirmation');
                MessageLog::create([
                    'appointment_id' => $a->id, 'customer_id' => $customers[$ci]->id, 'template_key' => 'booking_confirmation',
                    'recipient' => $customers[$ci]->phone, 'body' => $whatsapp->render($tpl->body, $a), 'channel' => 'click_to_chat',
                    'status' => 'sent', 'sent_at' => $a->confirmed_at, 'created_at' => $a->confirmed_at, 'updated_at' => $a->confirmed_at,
                ]);
            }
            if ($status === 'pending' && $customers[$ci]->whatsapp_updates_consent) {
                $tpl = $whatsapp->template('booking_acknowledgement');
                MessageLog::create([
                    'appointment_id' => $a->id, 'customer_id' => $customers[$ci]->id, 'template_key' => 'booking_acknowledgement',
                    'recipient' => $customers[$ci]->phone, 'body' => $whatsapp->render($tpl->body, $a), 'channel' => 'click_to_chat',
                    'status' => 'prepared', 'created_at' => $created, 'updated_at' => $created,
                ]);
            }
        }
    }
}

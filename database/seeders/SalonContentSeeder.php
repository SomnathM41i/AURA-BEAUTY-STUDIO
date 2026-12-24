<?php

namespace Database\Seeders;

use App\Models\GalleryImage;
use App\Models\MessageTemplate;
use App\Models\Promotion;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Business content for AURA BEAUTY STUDIO.
 *
 * "verified" services were seen in the salon's own Instagram posts
 * (see docs/RESEARCH.md). "sample" services fill the categories named in the
 * Instagram bio (Hair | Skin | Nails, plus makeup) and await owner approval.
 * No prices are invented: only Hair Botox has a published price.
 */
class SalonContentSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'hair' => ['Hair', 'Cuts, blow-dries and colour.'],
            'hair-treatments' => ['Hair Treatments', 'Smoothing and nourishing treatments for frizz and damage.'],
            'nails' => ['Nails', 'Nail art and extensions.'],
            'skin' => ['Skin', 'Facials and skin care for a fresh, healthy glow.'],
            'makeup' => ['Makeup', 'Makeup for parties, functions and special days.'],
        ];
        $cat = [];
        $i = 0;
        foreach ($categories as $slug => [$name, $desc]) {
            $cat[$slug] = ServiceCategory::updateOrCreate(['slug' => $slug], ['name' => $name, 'description' => $desc, 'sort_order' => $i++]);
        }

        $services = [
            ['hair-treatments', 'Hair Botox', 'A deep-conditioning treatment that tames frizz, nourishes from within and leaves hair glossy and manageable.', 120, 3000, 'onwards', 'verified', 'Instagram reel, 20 Dec 2026: "HAIR BOTOX at just ₹3,000 onwards"', '/images/ig/hair-botox-reel.jpg', true],
            ['hair-treatments', 'Permanent Hair Spa', 'A newly introduced hair spa for frizzy hair and grey strands. Less frizz. Less fuss. More grace.', 90, null, null, 'verified', 'Instagram reel, 23 Nov 2026: "NEW PERMANENT HAIR SPA"', '/images/ig/hair-spa-reel.jpg', true],
            ['hair', 'Haircut & Styling', 'Precision cuts, soft layers and feather cuts, finished with styling.', 60, null, null, 'verified', 'Instagram reel, 1 Dec 2026: "Your next hair transformation? At Aura." #Haircut', '/images/ig/haircut-reel.jpg', true],
            ['hair', 'Blow-dry & Blowout', 'Volume, bounce and a polished finish for any day that needs a good-hair moment.', 45, null, null, 'verified', 'Instagram reel, 28 Nov 2026: "Nothing a good blowout can\'t fix" #blowdry', '/images/ig/reel-dec02.jpg', true],
            ['hair', 'Global Hair Colour & Highlights', 'All-over colour and highlights, from rich brunettes to bold pops of red.', 150, null, null, 'verified', 'Instagram post, 10 Dec 2026: #GlobalHairColour #RedHighlights', '/images/ig/hair-colour.jpg', true],
            ['nails', 'Nail Art & Extensions', 'Custom nail sets, from soft pinks to jewellery-inspired gold detailing.', 90, null, null, 'verified', 'Instagram posts and reels, 2–15 Dec 2026 (#nailart)', '/images/ig/reel-dec15.jpg', true],
            ['skin', 'Facial', 'Skin treatments for a fresh, even glow. Ask the studio which facial suits your skin.', 60, null, null, 'sample', 'Category from Instagram bio; specific service is a placeholder', null, false],
            ['skin', 'Clean-up', 'A quick refresh for tired skin. Details to be confirmed by the studio.', 45, null, null, 'sample', 'Placeholder', null, false],
            ['makeup', 'Party & Occasion Makeup', 'Makeup for parties, functions and special days. Looks and pricing on consultation.', 75, null, null, 'sample', 'Instagram highlight: "Your complete destination for skin, hair, nails and makeup."', null, false],
        ];

        foreach ($services as $n => [$c, $name, $desc, $mins, $price, $suffix, $status, $source, $img, $featured]) {
            Service::updateOrCreate(['slug' => Str::slug($name)], [
                'service_category_id' => $cat[$c]->id,
                'name' => $name,
                'description' => $desc,
                'duration_minutes' => $mins,
                'price' => $price,
                'price_suffix' => $suffix,
                'content_status' => $status,
                'source_note' => $source,
                'image_path' => $img,
                'is_active' => true,
                'is_bookable' => true,
                'is_featured' => $featured,
                'sort_order' => $n,
            ]);
        }

        $gallery = [
            ['Soft layered blowout', 'Hair', 'reel-dec02.jpg', 'https://www.instagram.com/reel/DgeloO-oODB/'],
            ['Brunette with a cherry-red pop', 'Hair', 'hair-colour.jpg', 'https://www.instagram.com/p/Dgxt6ItjfsU/'],
            ['Feather cut', 'Hair', 'haircut-reel.jpg', 'https://www.instagram.com/reel/DgaGg4sNfoN/'],
            ['Gold-detailed nail set', 'Nails', 'reel-dec15.jpg', 'https://www.instagram.com/reel/Dg_0dF9NfnB/'],
            ['Hair Botox', 'Hair Treatments', 'hair-botox-reel.jpg', 'https://www.instagram.com/reel/DhMxA9PNh00/'],
            ['Nails like jewellery', 'Nails', 'reel-dec13.jpg', 'https://www.instagram.com/reel/Dg61xg3BsGT/'],
            ['Permanent Hair Spa', 'Hair Treatments', 'hair-spa-reel.jpg', 'https://www.instagram.com/reel/DgFswjoNU5Q/'],
            ['Frizz-taming transformation', 'Hair Treatments', 'reel-dec07.jpg', 'https://www.instagram.com/reel/DgrUVfeIkUT/'],
            ['Introducing Aura Beauty Studio', 'Brand', 'highlight-aura.jpg', 'https://www.instagram.com/stories/highlights/17923169463454937/'],
        ];
        foreach ($gallery as $n => [$title, $category, $file, $url]) {
            GalleryImage::updateOrCreate(['image_path' => "/images/ig/{$file}"], [
                'title' => $title,
                'category' => $category,
                'source_url' => $url,
                'source_note' => 'Business-owned Instagram post (@aurabeautystudio_07). Use subject to owner approval.',
                // The 150 px highlight cover is too small for the gallery grid; kept for the admin library.
                'is_published' => $category !== 'Brand',
                'sort_order' => $n,
            ]);
        }

        // Historical opening offer, kept for the record. Its date window has
        // passed, so it never shows on the public site.
        Promotion::updateOrCreate(['title' => 'Grand Opening: Flat 50% off all services'], [
            'description' => 'Opening-day offer for the launch on 21 November 2026.',
            'discount_percent' => 50,
            'starts_on' => '2026-11-21',
            'ends_on' => '2026-11-21',
            'is_active' => true,
            'applies_to_all' => true,
            'note' => 'Historical. Announced 20 Nov 2026 for opening day; exact end date not verified.',
        ]);
        $sample = Promotion::updateOrCreate(['title' => 'Sample: Hair Treatment Week'], [
            'description' => 'Example of a future offer, ready for the owner to edit and enable.',
            'discount_percent' => 15,
            'starts_on' => now()->addDays(12)->toDateString(),
            'ends_on' => now()->addDays(18)->toDateString(),
            'is_active' => false,
            'applies_to_all' => false,
            'note' => 'Demo sample, not a real offer.',
        ]);
        $sample->services()->sync(Service::whereIn('slug', ['hair-botox', 'permanent-hair-spa'])->pluck('id'));

        $this->templates();
    }

    private function templates(): void
    {
        $optOut = "\n\nReply STOP to stop WhatsApp updates.";
        $templates = [
            ['customer_booking_request', 'Customer booking request', 'transactional',
                "Hello {salon_name},\n\nI would like to book an appointment.\n\nName: {customer_name}\nService: {service}\nDate: {date}\nTime: {time}\n\nPlease confirm my appointment.\n\nThank you!"],
            ['booking_acknowledgement', 'Booking request received', 'transactional',
                "Hi {first_name}, thank you for choosing {salon_name} ✨\n\nWe have received your booking request:\nService: {service}\nDate: {date}\nTime: {time}\nReference: {reference}\n\nThis is a request, not yet a confirmation. Our team will confirm your appointment shortly.".$optOut],
            ['booking_confirmation', 'Appointment confirmed', 'transactional',
                "Hi {first_name}, your appointment at {salon_name} is confirmed ✅\n\nService: {service}\nDate: {date}\nTime: {time}\nReference: {reference}\n\n📍 {address}\nDirections: {maps_url}\n\nNeed to change something? Just reply to this message.".$optOut],
            ['appointment_reminder', 'Appointment reminder', 'transactional',
                "Hi {first_name}, a gentle reminder of your {service} appointment at {salon_name} on {date} at {time}.\n\n📍 {address}\n\nPlease reply if you need to reschedule. See you soon!".$optOut],
            ['appointment_cancellation', 'Appointment cancelled', 'transactional',
                "Hi {first_name}, your {service} appointment on {date} at {time} (ref {reference}) has been cancelled.\n\nWe would love to see you another time. Reply here or book again: {booking_url}".$optOut],
            ['appointment_rescheduled', 'Appointment rescheduled', 'transactional',
                "Hi {first_name}, your {service} appointment at {salon_name} has been moved.\n\nPrevious: {old_date}, {old_time}\nNew: {date} at {time}\nReference: {reference}\n\nPlease reply if the new time does not suit you.".$optOut],
            ['follow_up', 'Follow-up after visit', 'transactional',
                "Hi {first_name}, thank you for visiting {salon_name} for your {service} 💛\n\nWe hope you love the result! If you have a moment, we would be grateful for your feedback. You can also find us on Instagram: {instagram_url}".$optOut],
            ['owner_new_booking', 'Salon alert: new booking', 'transactional',
                "🔔 New booking request\n{customer_name} ({customer_phone})\n{service}\n{date}, {time}\nRef: {reference}\nNotes: {notes}"],
            ['test_message', 'Test message', 'transactional',
                "This is a test message from {salon_name}'s booking system. No action is needed."],
        ];

        foreach ($templates as [$key, $name, $category, $body]) {
            MessageTemplate::updateOrCreate(['key' => $key], ['name' => $name, 'category' => $category, 'body' => $body, 'is_active' => true]);
        }
    }
}

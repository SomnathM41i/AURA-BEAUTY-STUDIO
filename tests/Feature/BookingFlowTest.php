<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Customer;
use App\Models\MessageLog;
use App\Models\Promotion;
use App\Models\Service;
use App\Models\User;
use App\Services\WhatsApp\MessageDispatcher;
use Carbon\Carbon;
use Database\Seeders\SalonContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class BookingFlowTest extends TestCase
{
    use RefreshDatabase;

    private Service $botox;

    protected function setUp(): void
    {
        parent::setUp();
        // Wednesday 6 January 2027, 09:00 IST
        Carbon::setTestNow(Carbon::parse('2027-01-06 09:00:00', 'Asia/Kolkata'));
        $this->seed(SalonContentSeeder::class);
        $this->botox = Service::where('slug', 'hair-botox')->firstOrFail(); // 120 min
    }

    private function book(array $overrides = [])
    {
        return $this->post('/book', array_merge([
            'service_id' => $this->botox->id,
            'date' => '2027-01-07',
            'time' => '11:00',
            'name' => 'Asha Test',
            'phone' => '98765 43210',
            'email' => 'asha@example.com',
            'notes' => 'First visit',
            'whatsapp_updates_consent' => true,
            'marketing_consent' => false,
            'policy' => true,
        ], $overrides));
    }

    public function test_public_pages_load(): void
    {
        foreach (['/', '/about', '/services', '/gallery', '/contact', '/book'] as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_customer_can_request_a_booking_which_starts_pending(): void
    {
        $response = $this->book();

        $appointment = Appointment::sole();
        $response->assertRedirect();
        $this->assertStringContainsString('/book/confirmed/'.$appointment->reference, $response->headers->get('Location'));

        $this->assertSame(Appointment::PENDING, $appointment->status);
        $this->assertNull($appointment->confirmed_at);
        $this->assertSame('2027-01-07 13:00:00', $appointment->ends_at->format('Y-m-d H:i:s'));

        $customer = Customer::sole();
        $this->assertSame('919876543210', $customer->phone);
        $this->assertTrue($customer->whatsapp_updates_consent);
        $this->assertFalse($customer->marketing_consent);

        // Acknowledgement prepared for the customer
        $this->assertDatabaseHas('message_logs', ['appointment_id' => $appointment->id, 'template_key' => 'booking_acknowledgement']);
    }

    public function test_confirmation_page_requires_a_signed_link(): void
    {
        $this->book();
        $ref = Appointment::sole()->reference;

        $this->get("/book/confirmed/{$ref}")->assertForbidden();
        $this->get(URL::temporarySignedRoute('booking.confirmed', now()->addHour(), ['reference' => $ref]))->assertOk();
    }

    public function test_repeat_booking_reuses_the_customer_record(): void
    {
        $this->book();
        $this->book(['time' => '15:00', 'phone' => '+91 98765-43210']);

        $this->assertSame(1, Customer::count());
        $this->assertSame(2, Appointment::count());
    }

    public function test_validation_rejects_bad_input(): void
    {
        $this->book(['phone' => '12345'])->assertSessionHasErrors('phone');
        $this->book(['policy' => false])->assertSessionHasErrors('policy');
        $this->book(['name' => ''])->assertSessionHasErrors('name');
        $this->book(['date' => '2027-01-05'])->assertSessionHasErrors('date'); // past
        $this->assertSame(0, Appointment::count());
    }

    public function test_times_outside_opening_hours_or_too_soon_are_rejected(): void
    {
        $this->book(['time' => '19:00'])->assertSessionHasErrors('time'); // 2h service ends after 20:00
        $this->book(['date' => '2027-01-06', 'time' => '09:30'])->assertSessionHasErrors('time'); // before opening/min notice
        $this->assertSame(0, Appointment::count());
    }

    public function test_capacity_prevents_overbooking_the_same_slot(): void
    {
        // Default capacity is 2 chairs.
        $this->book(['phone' => '9000000001']);
        $this->book(['phone' => '9000000002']);
        $this->book(['phone' => '9000000003'])->assertSessionHasErrors('time');

        $this->assertSame(2, Appointment::count());

        // Overlapping (not identical) start is also blocked; a later non-overlapping one is fine.
        $this->book(['phone' => '9000000004', 'time' => '12:30'])->assertSessionHasErrors('time');
        $this->book(['phone' => '9000000005', 'time' => '13:00'])->assertSessionDoesntHaveErrors();

        $slots = collect($this->getJson("/book/slots?service_id={$this->botox->id}&date=2027-01-07")->json('slots'));
        $this->assertFalse($slots->firstWhere('time', '11:00')['available']);
        $this->assertTrue($slots->firstWhere('time', '15:00')['available']);
    }

    public function test_cancelled_bookings_release_their_slot(): void
    {
        $this->book(['phone' => '9000000001']);
        $this->book(['phone' => '9000000002']);
        Appointment::first()->update(['status' => Appointment::CANCELLED]);

        $this->book(['phone' => '9000000003'])->assertSessionDoesntHaveErrors();
    }

    public function test_admin_area_requires_login_and_public_registration_is_disabled(): void
    {
        $this->get('/admin')->assertRedirect('/login');
        $this->get('/admin/customers')->assertRedirect('/login');
        $this->get('/register')->assertNotFound();
    }

    public function test_owner_confirms_completes_and_schedules_follow_up(): void
    {
        $this->book();
        $appointment = Appointment::sole();
        $owner = User::factory()->create();

        $this->actingAs($owner)->get('/admin')->assertOk();
        $this->actingAs($owner)->get("/admin/appointments/{$appointment->id}")->assertOk();

        // Cannot jump straight from pending to completed
        $this->actingAs($owner)->patch("/admin/appointments/{$appointment->id}/status", ['status' => 'completed'])->assertSessionHasErrors('status');

        $this->actingAs($owner)->patch("/admin/appointments/{$appointment->id}/status", ['status' => 'confirmed'])
            ->assertSessionHas('whatsapp');
        $appointment->refresh();
        $this->assertSame(Appointment::CONFIRMED, $appointment->status);
        $this->assertNotNull($appointment->confirmed_at);

        $confirmation = MessageLog::where('template_key', 'booking_confirmation')->sole();
        $this->assertSame('prepared', $confirmation->status);
        $this->assertStringContainsString($appointment->reference, $confirmation->body);
        $this->assertStringContainsString('https://wa.me/919876543210?text=', $confirmation->clickToChatUrl());

        $this->actingAs($owner)->patch("/admin/appointments/{$appointment->id}/status", [
            'status' => 'completed',
            'follow_up_at' => '2027-01-09 11:00',
        ])->assertSessionHasNoErrors();
        $appointment->refresh();
        $this->assertSame(Appointment::COMPLETED, $appointment->status);
        $this->assertSame('2027-01-09 11:00', $appointment->follow_up_at->format('Y-m-d H:i'));

        // Follow-up is queued once it becomes due, and only once.
        Carbon::setTestNow(Carbon::parse('2027-01-09 11:05', 'Asia/Kolkata'));
        app(MessageDispatcher::class)->run();
        app(MessageDispatcher::class)->run();
        $this->assertSame(1, MessageLog::where('template_key', 'follow_up')->count());
        $this->assertSame('queued', MessageLog::where('template_key', 'follow_up')->value('status'));
    }

    public function test_confirming_cannot_double_book_confirmed_appointments(): void
    {
        $owner = User::factory()->create();
        $this->book(['phone' => '9000000001']);
        $this->book(['phone' => '9000000002']);
        // Shrink capacity to one chair after both requests came in.
        app(\App\Services\SalonSettings::class)->set(['capacity' => 1]);

        [$a, $b] = Appointment::orderBy('id')->get();
        $this->actingAs($owner)->patch("/admin/appointments/{$a->id}/status", ['status' => 'confirmed'])->assertSessionHasNoErrors();
        $this->actingAs($owner)->patch("/admin/appointments/{$b->id}/status", ['status' => 'confirmed'])->assertSessionHasErrors('status');
        $this->assertSame(Appointment::PENDING, $b->fresh()->status);
    }

    public function test_reschedule_checks_availability_and_prepares_message(): void
    {
        $owner = User::factory()->create();
        $this->book();
        $a = Appointment::sole();

        $this->actingAs($owner)->patch("/admin/appointments/{$a->id}/reschedule", ['date' => '2027-01-08', 'time' => '19:30'])->assertSessionHasErrors('time');
        $this->actingAs($owner)->patch("/admin/appointments/{$a->id}/reschedule", ['date' => '2027-01-08', 'time' => '14:00'])->assertSessionHasNoErrors();

        $a->refresh();
        $this->assertSame('2027-01-08 14:00', $a->starts_at->format('Y-m-d H:i'));
        $this->assertSame('2027-01-07 11:00', $a->previous_starts_at->format('Y-m-d H:i'));
        $this->assertStringContainsString('Previous: Thursday, 7 January 2027, 11:00 AM', MessageLog::where('template_key', 'appointment_rescheduled')->sole()->body);
    }

    public function test_reminders_respect_consent_and_opt_out(): void
    {
        $owner = User::factory()->create();
        $this->book(['phone' => '9000000001']);
        $this->book(['phone' => '9000000002', 'whatsapp_updates_consent' => false]);
        foreach (Appointment::all() as $a) {
            $this->actingAs($owner)->patch("/admin/appointments/{$a->id}/status", ['status' => 'confirmed', 'notify' => false]);
        }

        Carbon::setTestNow(Carbon::parse('2027-01-06 11:30', 'Asia/Kolkata')); // < 24h before
        app(MessageDispatcher::class)->run();

        $reminders = MessageLog::where('template_key', 'appointment_reminder')->get();
        $this->assertCount(2, $reminders);
        $this->assertSame(['queued', 'skipped'], $reminders->sortBy('id')->pluck('status')->all());

        // Opted-out customers get nothing, even transactional messages.
        $c = Customer::where('phone', '919000000001')->first();
        $c->update(['whatsapp_opted_out_at' => now()]);
        $this->actingAs($owner)->post('/admin/appointments/'.$c->appointments()->first()->id.'/message', ['template' => 'booking_confirmation']);
        $this->assertSame('skipped', MessageLog::latest('id')->first()->status);
    }

    public function test_expired_and_disabled_promotions_do_not_show_publicly(): void
    {
        // Seeded: historical opening offer (expired) + disabled sample.
        $this->get('/services')->assertInertia(fn ($page) => $page->where('promotions', []));

        Promotion::create(['title' => 'Live offer', 'discount_percent' => 20, 'starts_on' => '2027-01-01', 'ends_on' => '2027-01-31', 'is_active' => true, 'applies_to_all' => true]);
        $this->get('/services')->assertInertia(fn ($page) => $page->where('promotions.0.title', 'Live offer'));

        $botox = collect($this->get('/services')->viewData('page')['props']['catalog'])->flatMap(fn ($c) => $c['services'])->firstWhere('slug', 'hair-botox');
        $this->assertSame(2400, $botox['promo_price']);

        Carbon::setTestNow(Carbon::parse('2027-02-01 10:00', 'Asia/Kolkata'));
        $this->get('/services')->assertInertia(fn ($page) => $page->where('promotions', []));
    }

    public function test_customer_export_requires_password_confirmation(): void
    {
        $owner = User::factory()->create();
        $this->actingAs($owner)->get('/admin/customers/export')->assertRedirect('/confirm-password');

        $this->book();
        $r = $this->actingAs($owner)->withSession(['auth.password_confirmed_at' => now()->unix()])
            ->get('/admin/customers/export');
        $r->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_staff_can_manage_customers_and_services(): void
    {
        $owner = User::factory()->create();
        $this->actingAs($owner)->post('/admin/customers', ['name' => 'Walk In', 'phone' => '9123456780', 'marketing_consent' => true])->assertRedirect();
        $customer = Customer::where('phone', '919123456780')->sole();
        $this->assertNotNull($customer->marketing_consent_at);

        $this->actingAs($owner)->post('/admin/customers', ['name' => 'Dup', 'phone' => '91234 56780'])->assertSessionHasErrors('phone');

        $this->actingAs($owner)->post("/admin/services/{$this->botox->id}", [
            'service_category_id' => $this->botox->service_category_id,
            'name' => 'Hair Botox',
            'duration_minutes' => 90,
            'price' => 3500,
            'price_suffix' => 'onwards',
            'content_status' => 'verified',
            'is_active' => true,
            'is_bookable' => true,
            'is_featured' => true,
        ])->assertSessionHasNoErrors();
        $this->assertSame(3500, $this->botox->fresh()->price);

        $this->actingAs($owner)->delete("/admin/customers/{$customer->id}")->assertRedirect('/admin/customers');
        $this->assertModelMissing($customer);
    }
}

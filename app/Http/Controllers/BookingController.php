<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Service;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Services\SalonSettings;
use App\Services\WhatsApp\WhatsAppService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function __construct(
        private AvailabilityService $availability,
        private BookingService $bookings,
        private SalonSettings $settings,
    ) {}

    public function create(Request $request, PublicSiteController $site): Response
    {
        return Inertia::render('public/book', [
            'catalog' => $site->catalog(),
            'preselected' => $request->query('service'),
            'bookingWindow' => [
                'today' => CarbonImmutable::today()->toDateString(),
                'last' => $this->availability->lastBookableDate()->toDateString(),
            ],
        ]);
    }

    /** Days of a month with open/available flags for the date picker. */
    public function month(Request $request): JsonResponse
    {
        $data = $request->validate([
            'service_id' => ['required', 'integer'],
            'month' => ['required', 'date_format:Y-m'],
        ]);
        $service = Service::active()->where('is_bookable', true)->findOrFail($data['service_id']);

        return response()->json([
            'days' => $this->availability->month($service->duration_minutes, CarbonImmutable::parse($data['month'].'-01')),
        ]);
    }

    public function slots(Request $request): JsonResponse
    {
        $data = $request->validate([
            'service_id' => ['required', 'integer'],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);
        $service = Service::active()->where('is_bookable', true)->findOrFail($data['service_id']);

        return response()->json([
            'slots' => $this->availability->slotsFor($service->duration_minutes, CarbonImmutable::parse($data['date'])),
        ]);
    }

    public function store(Request $request, WhatsAppService $whatsapp): RedirectResponse
    {
        // Honeypot: bots fill every field.
        abort_if(filled($request->input('website')), 422);

        $data = $request->validate([
            'service_id' => ['required', 'integer', Rule::exists('services', 'id')->where('is_active', true)->where('is_bookable', true)],
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'time' => ['required', 'date_format:H:i'],
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'phone' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email:rfc', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
            'whatsapp_updates_consent' => ['boolean'],
            'marketing_consent' => ['boolean'],
            'policy' => ['accepted'],
        ], [
            'policy.accepted' => 'Please confirm you have read the booking policy.',
            'service_id.exists' => 'This service is not available for online booking.',
        ]);

        $appointment = $this->bookings->request($data);

        // Booking acknowledgement for the customer. In click-to-chat mode it
        // waits in the admin outbox; with the Cloud API it is sent right away.
        if ($appointment->customer->whatsapp_updates_consent) {
            $whatsapp->prepare('booking_acknowledgement', $appointment, deliverNow: config('whatsapp.driver') !== 'click_to_chat');
        }
        $whatsapp->notifyOwner($appointment);

        return redirect()->to(URL::temporarySignedRoute('booking.confirmed', now()->addDays(14), ['reference' => $appointment->reference]));
    }

    /** Signed link, so references cannot be guessed to read someone else's booking. */
    public function confirmed(string $reference, WhatsAppService $whatsapp): Response
    {
        $a = Appointment::with('customer')->where('reference', $reference)->firstOrFail();

        return Inertia::render('public/booking-confirmed', [
            'booking' => [
                'reference' => $a->reference,
                'status' => $a->status,
                'service' => $a->service_name,
                'date' => $a->starts_at->format('l, j F Y'),
                'time' => $a->starts_at->format('g:i A'),
                'duration_minutes' => $a->duration_minutes,
                'first_name' => explode(' ', trim($a->customer->name))[0],
                'whatsapp_updates' => $a->customer->whatsapp_updates_consent,
            ],
            'whatsappUrl' => $whatsapp->customerToSalonLink([
                'name' => $a->customer->name,
                'service' => $a->service_name,
                'date' => $a->starts_at->format('l, j F Y'),
                'time' => $a->starts_at->format('g:i A'),
                'reference' => $a->reference,
            ]),
        ]);
    }
}

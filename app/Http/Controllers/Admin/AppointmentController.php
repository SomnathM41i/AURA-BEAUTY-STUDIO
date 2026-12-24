<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Service;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Services\WhatsApp\WhatsAppService;
use App\Support\Presenters;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function __construct(private BookingService $bookings, private WhatsAppService $whatsapp) {}

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in([...Appointment::STATUSES, 'upcoming'])],
            'search' => ['nullable', 'string', 'max:80'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'service_id' => ['nullable', 'integer'],
        ]);

        $query = Appointment::with('customer')
            ->when($filters['status'] ?? null, function ($q, $status) {
                $status === 'upcoming'
                    ? $q->whereIn('status', Appointment::BLOCKING)->where('starts_at', '>=', now())
                    : $q->where('status', $status);
            })
            ->when($filters['search'] ?? null, function ($q, $term) {
                $digits = preg_replace('/\D/', '', $term);
                $q->where(function ($q) use ($term, $digits) {
                    $q->where('reference', 'like', "%{$term}%")
                        ->orWhere('service_name', 'like', "%{$term}%")
                        ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$term}%")
                            ->when(strlen($digits) >= 4, fn ($c) => $c->orWhere('phone', 'like', "%{$digits}%")));
                });
            })
            ->when($filters['from'] ?? null, fn ($q, $d) => $q->where('starts_at', '>=', CarbonImmutable::parse($d)->startOfDay()))
            ->when($filters['to'] ?? null, fn ($q, $d) => $q->where('starts_at', '<=', CarbonImmutable::parse($d)->endOfDay()))
            ->when($filters['service_id'] ?? null, fn ($q, $id) => $q->where('service_id', $id));

        $query = ($filters['status'] ?? null) === 'upcoming' || ($filters['status'] ?? null) === 'pending'
            ? $query->orderBy('starts_at')
            : $query->orderByDesc('starts_at');

        return Inertia::render('admin/appointments/index', [
            'appointments' => $query->paginate(20)->withQueryString()->through(fn ($a) => Presenters::appointment($a)),
            'filters' => $filters,
            'counts' => collect(Appointment::STATUSES)->mapWithKeys(fn ($s) => [$s => Appointment::where('status', $s)->count()]),
            'services' => Service::orderBy('name')->get(['id', 'name', 'duration_minutes', 'price', 'is_active']),
        ]);
    }

    public function calendar(Request $request): Response
    {
        $view = in_array($request->query('view'), ['day', 'week', 'month'], true) ? $request->query('view') : 'week';
        $date = CarbonImmutable::parse($request->query('date', today()->toDateString()));

        [$from, $to] = match ($view) {
            'day' => [$date->startOfDay(), $date->endOfDay()],
            'week' => [$date->startOfWeek(), $date->endOfWeek()],
            'month' => [$date->startOfMonth()->startOfWeek(), $date->endOfMonth()->endOfWeek()],
        };

        $appointments = Appointment::with('customer')
            ->whereBetween('starts_at', [$from, $to])
            ->where('status', '!=', Appointment::CANCELLED)
            ->orderBy('starts_at')->get();

        $availability = app(AvailabilityService::class);
        $hours = collect(range(0, 6))->map(function ($i) use ($from, $availability) {
            $h = $availability->hoursFor($from->addDays($i));

            return $h ? [$h[0]->format('H:i'), $h[1]->format('H:i')] : null;
        });

        return Inertia::render('admin/appointments/calendar', [
            'view' => $view,
            'date' => $date->toDateString(),
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'appointments' => $appointments->map(fn ($a) => Presenters::appointment($a)),
            'dayHours' => [
                'open' => $hours->filter()->min(fn ($h) => $h[0]) ?? '10:00',
                'close' => $hours->filter()->max(fn ($h) => $h[1]) ?? '20:00',
            ],
            'capacity' => $availability->capacity(),
        ]);
    }

    public function show(Appointment $appointment): Response
    {
        $appointment->load(['customer', 'messages', 'service']);

        $history = $appointment->customer->appointments()->whereKeyNot($appointment->id)->limit(10)->get();

        return Inertia::render('admin/appointments/show', [
            'appointment' => Presenters::appointment($appointment),
            'customer' => Presenters::customer($appointment->customer),
            'consent' => [
                'updates' => $appointment->customer->canReceiveBookingUpdates(),
                'marketing' => $appointment->customer->canReceiveMarketing(),
            ],
            'history' => $history->map(fn ($a) => Presenters::appointment($a, false)),
            'messages' => $appointment->messages->map(fn ($m) => Presenters::message($m)),
            'transitions' => BookingService::TRANSITIONS[$appointment->status] ?? [],
            'templates' => collect(WhatsAppService::TEMPLATES)->except(['customer_booking_request', 'owner_new_booking', 'test_message']),
            'activity' => Activity::where('appointment_id', $appointment->id)->with('user:id,name')->latest()->get()
                ->map(fn ($a) => ['id' => $a->id, 'description' => $a->description, 'user' => $a->user?->name, 'created_at' => $a->created_at->toIso8601String()]),
        ]);
    }

    /** Booking taken by phone, Instagram DM or walk-in. */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'service_id' => ['required', 'integer', Rule::exists('services', 'id')],
            'date' => ['required', 'date_format:Y-m-d'],
            'time' => ['required', 'date_format:H:i'],
            'customer_id' => ['nullable', 'integer', Rule::exists('customers', 'id')],
            'name' => ['required_without:customer_id', 'nullable', 'string', 'max:80'],
            'phone' => ['required_without:customer_id', 'nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
            'source' => ['required', Rule::in(['phone', 'walk_in', 'instagram', 'whatsapp', 'website'])],
            'whatsapp_updates_consent' => ['boolean'],
            'confirm_now' => ['boolean'],
        ]);

        if (! empty($data['customer_id'])) {
            $c = Customer::findOrFail($data['customer_id']);
            $data['name'] = $c->name;
            $data['phone'] = $c->phone;
        }

        $appointment = $this->bookings->request($data, $data['source'], enforceNotice: false);

        if (! empty($data['confirm_now'])) {
            $this->bookings->transition($appointment, Appointment::CONFIRMED);
        }

        return to_route('admin.appointments.show', $appointment)->with('success', "Appointment {$appointment->reference} created.");
    }

    public function updateStatus(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(Appointment::STATUSES)],
            'reason' => ['nullable', 'string', 'max:200'],
            'follow_up_at' => ['nullable', 'date', 'after:now'],
            'notify' => ['boolean'],
        ]);

        $this->bookings->transition($appointment, $data['status'], $data);

        $template = match ($data['status']) {
            Appointment::CONFIRMED => 'booking_confirmation',
            Appointment::CANCELLED => 'appointment_cancellation',
            default => null,
        };

        $flash = ['success' => 'Appointment marked '.str_replace('_', '-', $data['status']).'.'];

        if ($template && ($data['notify'] ?? true)) {
            $log = $this->whatsapp->prepare($template, $appointment);
            $flash['whatsapp'] = Presenters::message($log);
        }

        return back()->with($flash);
    }

    public function reschedule(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'time' => ['required', 'date_format:H:i'],
            'notify' => ['boolean'],
        ]);

        $this->bookings->reschedule($appointment, $data['date'], $data['time']);

        $flash = ['success' => 'Appointment moved to '.$appointment->starts_at->format('D j M, g:i A').'.'];
        if ($data['notify'] ?? true) {
            $flash['whatsapp'] = Presenters::message($this->whatsapp->prepare('appointment_rescheduled', $appointment));
        }

        return back()->with($flash);
    }

    public function updateNotes(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate(['internal_notes' => ['nullable', 'string', 'max:2000']]);
        $appointment->update($data);

        return back()->with('success', 'Internal notes saved.');
    }

    public function updateFollowUp(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate(['follow_up_at' => ['required', 'date']]);
        abort_unless($appointment->status === Appointment::COMPLETED, 422, 'Only completed appointments have follow-ups.');
        $appointment->update($data);
        Activity::record('booking.follow_up', "Follow-up for {$appointment->reference} scheduled for ".$appointment->follow_up_at->format('D j M, g:i A'), appointment: $appointment);

        return back()->with('success', 'Follow-up scheduled.');
    }

    public function message(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate(['template' => ['required', Rule::in(array_keys(WhatsAppService::TEMPLATES))]]);
        $log = $this->whatsapp->prepare($data['template'], $appointment);

        return back()->with([
            $log->status === 'skipped' ? 'error' : 'success' => $log->status === 'skipped' ? 'Not prepared: '.$log->error : 'WhatsApp message ready.',
            'whatsapp' => Presenters::message($log),
        ]);
    }

    /** Slot lookup for admin reschedule/new booking dialogs (ignores the minimum notice). */
    public function slots(Request $request, AvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'service_id' => ['nullable', 'integer'],
            'duration' => ['nullable', 'integer', 'min:5', 'max:600'],
            'date' => ['required', 'date_format:Y-m-d'],
            'ignore' => ['nullable', 'integer'],
        ]);
        $duration = $data['duration'] ?? Service::findOrFail($data['service_id'])->duration_minutes;
        $date = CarbonImmutable::parse($data['date']);
        $hours = $availability->hoursFor($date);
        $slots = [];
        if ($hours) {
            $interval = max(5, (int) app(\App\Services\SalonSettings::class)->get('slot_interval_minutes', 30));
            for ($t = $hours[0]; $t->addMinutes($duration)->lte($hours[1]); $t = $t->addMinutes($interval)) {
                $error = $availability->check($t, $duration, $data['ignore'] ?? null, enforceNotice: false);
                $slots[] = ['time' => $t->format('H:i'), 'available' => $error === null, 'reason' => $error];
            }
        }

        return response()->json(['slots' => $slots, 'closed' => $hours === null]);
    }
}

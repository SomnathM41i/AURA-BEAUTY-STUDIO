<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\MessageLog;
use App\Support\Presenters;
use Carbon\CarbonImmutable;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $today = CarbonImmutable::today();

        $todays = Appointment::with('customer')
            ->whereDate('starts_at', $today)
            ->whereIn('status', [Appointment::PENDING, Appointment::CONFIRMED, Appointment::COMPLETED, Appointment::NO_SHOW])
            ->orderBy('starts_at')->get();

        $upcoming = Appointment::with('customer')
            ->whereIn('status', Appointment::BLOCKING)
            ->where('starts_at', '>=', now())
            ->orderBy('starts_at')->limit(8)->get();

        // Bookings per day: past 7 days and next 7 days, split by status.
        $from = $today->subDays(6);
        $to = $today->addDays(7);
        $rows = Appointment::whereBetween('starts_at', [$from, $to->endOfDay()])->get(['starts_at', 'status']);
        $byDay = [];
        for ($d = $from; $d->lte($to); $d = $d->addDay()) {
            $dayRows = $rows->filter(fn ($r) => $r->starts_at->isSameDay($d));
            $byDay[] = [
                'date' => $d->toDateString(),
                'is_today' => $d->isSameDay($today),
                'counts' => collect(Appointment::STATUSES)->mapWithKeys(fn ($s) => [$s => $dayRows->where('status', $s)->count()])->all(),
            ];
        }

        $topServices = Appointment::selectRaw('service_name, count(*) as total')
            ->where('starts_at', '>=', $today->subDays(90))
            ->whereNotIn('status', [Appointment::CANCELLED])
            ->groupBy('service_name')->orderByDesc('total')->limit(5)->get()
            ->map(fn ($r) => ['name' => $r->service_name, 'total' => (int) $r->total]);

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'today' => $todays->whereIn('status', Appointment::BLOCKING)->count(),
                'pending' => Appointment::where('status', Appointment::PENDING)->count(),
                'confirmed_upcoming' => Appointment::where('status', Appointment::CONFIRMED)->where('starts_at', '>=', now())->count(),
                'completed_month' => Appointment::where('status', Appointment::COMPLETED)->where('starts_at', '>=', $today->startOfMonth())->count(),
                'customers' => Customer::count(),
                'new_customers_month' => Customer::where('created_at', '>=', $today->startOfMonth())->count(),
            ],
            'today' => $todays->map(fn ($a) => Presenters::appointment($a)),
            'upcoming' => $upcoming->map(fn ($a) => Presenters::appointment($a)),
            'byDay' => $byDay,
            'topServices' => $topServices,
            'activity' => Activity::with('customer:id,name')->latest()->limit(12)->get()->map(fn ($a) => [
                'id' => $a->id,
                'type' => $a->type,
                'description' => $a->description,
                'customer' => $a->customer?->only('id', 'name'),
                'appointment_id' => $a->appointment_id,
                'created_at' => $a->created_at->toIso8601String(),
            ]),
            'outbox' => MessageLog::with(['customer:id,name', 'appointment'])->whereIn('status', ['queued', 'prepared'])
                ->orderByRaw('coalesce(due_at, created_at)')->limit(6)->get()->map(fn ($m) => Presenters::message($m)),
        ]);
    }
}

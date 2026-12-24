<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Appointment;
use App\Models\Customer;
use App\Services\PhoneNumber;
use App\Support\Presenters;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:80'],
            'consent' => ['nullable', Rule::in(['marketing', 'updates', 'opted_out'])],
            'sort' => ['nullable', Rule::in(['recent', 'name', 'visits'])],
        ]);

        $customers = $this->baseQuery()
            ->when($filters['search'] ?? null, function ($q, $term) {
                $digits = preg_replace('/\D/', '', $term);
                $q->where(fn ($q) => $q->where('name', 'like', "%{$term}%")->orWhere('email', 'like', "%{$term}%")
                    ->when(strlen($digits) >= 4, fn ($q) => $q->orWhere('phone', 'like', "%{$digits}%")));
            })
            ->when(($filters['consent'] ?? null) === 'marketing', fn ($q) => $q->where('marketing_consent', true)->whereNull('whatsapp_opted_out_at'))
            ->when(($filters['consent'] ?? null) === 'updates', fn ($q) => $q->where('whatsapp_updates_consent', true)->whereNull('whatsapp_opted_out_at'))
            ->when(($filters['consent'] ?? null) === 'opted_out', fn ($q) => $q->whereNotNull('whatsapp_opted_out_at'))
            ->when(($filters['sort'] ?? 'recent') === 'name', fn ($q) => $q->orderBy('name'))
            ->when(($filters['sort'] ?? 'recent') === 'visits', fn ($q) => $q->orderByDesc('completed_visits_count'))
            ->when(($filters['sort'] ?? 'recent') === 'recent', fn ($q) => $q->latest())
            ->paginate(20)->withQueryString()
            ->through(fn ($c) => Presenters::customer($c));

        return Inertia::render('admin/customers/index', [
            'customers' => $customers,
            'filters' => $filters,
            'totals' => [
                'all' => Customer::count(),
                'marketing' => Customer::where('marketing_consent', true)->whereNull('whatsapp_opted_out_at')->count(),
                'repeat' => Customer::has('appointments', '>=', 2)->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/customers/form', ['customer' => null]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $customer = Customer::create([...$data, 'source' => 'admin', 'marketing_consent_at' => $data['marketing_consent'] ? now() : null]);
        Activity::record('customer.created', "Customer {$customer->name} added by staff", $customer);

        return to_route('admin.customers.show', $customer)->with('success', 'Customer added.');
    }

    public function show(Customer $customer): Response
    {
        $customer->loadCount(['appointments', 'appointments as completed_visits_count' => fn ($q) => $q->where('status', Appointment::COMPLETED)])
            ->load(['lastVisit', 'appointments', 'messages.appointment']);

        $services = $customer->appointments->where('status', Appointment::COMPLETED)->countBy('service_name')->sortDesc();

        return Inertia::render('admin/customers/show', [
            'customer' => Presenters::customer($customer),
            'appointments' => $customer->appointments->map(fn ($a) => Presenters::appointment($a, false)),
            'services' => $services->map(fn ($n, $name) => ['name' => $name, 'count' => $n])->values(),
            'messages' => $customer->messages->take(20)->map(fn ($m) => Presenters::message($m))->values(),
            'bookableServices' => \App\Models\Service::orderBy('name')->get(['id', 'name', 'duration_minutes', 'price', 'is_active']),
            'spend' => $customer->appointments->where('status', Appointment::COMPLETED)->sum(fn ($a) => $a->price_quoted ? round($a->price_quoted * (100 - ($a->discount_percent ?? 0)) / 100) : 0),
        ]);
    }

    public function edit(Customer $customer): Response
    {
        return Inertia::render('admin/customers/form', ['customer' => Presenters::customer($customer)]);
    }

    public function update(Request $request, Customer $customer): RedirectResponse
    {
        $data = $this->validated($request, $customer);

        if ($data['marketing_consent'] && ! $customer->marketing_consent) {
            $data['marketing_consent_at'] = now();
        }
        if (! $data['marketing_consent']) {
            $data['marketing_consent_at'] = null;
        }
        $optedOut = $request->boolean('whatsapp_opted_out');
        $data['whatsapp_opted_out_at'] = $optedOut ? ($customer->whatsapp_opted_out_at ?? now()) : null;

        $customer->update($data);

        return to_route('admin.customers.show', $customer)->with('success', 'Customer updated.');
    }

    public function destroy(Customer $customer): RedirectResponse
    {
        $name = $customer->name;
        $customer->delete(); // cascades to appointments, messages and activity
        Activity::record('customer.deleted', "Customer record for {$name} permanently deleted");

        return to_route('admin.customers.index')->with('success', "{$name}'s record and booking history were deleted.");
    }

    /** CSV export. Route requires a recent password confirmation. */
    public function export(Request $request): StreamedResponse
    {
        $onlyMarketing = $request->boolean('marketing');
        Activity::record('customer.export', 'Customer list exported'.($onlyMarketing ? ' (marketing opt-ins only)' : '').' by '.$request->user()->name);

        $query = $this->baseQuery()->orderBy('name')
            ->when($onlyMarketing, fn ($q) => $q->where('marketing_consent', true)->whereNull('whatsapp_opted_out_at'));

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Name', 'Mobile', 'Email', 'Total bookings', 'Completed visits', 'Last visit', 'WhatsApp updates', 'Marketing consent', 'Opted out', 'Customer since']);
            $query->chunk(200, function ($rows) use ($out) {
                foreach ($rows as $c) {
                    fputcsv($out, [
                        $c->name, '+'.$c->phone, $c->email, $c->appointments_count, $c->completed_visits_count,
                        $c->lastVisit?->starts_at?->toDateString(), $c->whatsapp_updates_consent ? 'yes' : 'no',
                        $c->marketing_consent ? 'yes' : 'no', $c->whatsapp_opted_out_at ? 'yes' : 'no', $c->created_at->toDateString(),
                    ]);
                }
            });
            fclose($out);
        }, 'aura-customers-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv']);
    }

    private function baseQuery()
    {
        return Customer::query()
            ->withCount(['appointments', 'appointments as completed_visits_count' => fn ($q) => $q->where('status', Appointment::COMPLETED)])
            ->with('lastVisit');
    }

    private function validated(Request $request, ?Customer $customer = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'phone' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:120'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'whatsapp_updates_consent' => ['boolean'],
            'marketing_consent' => ['boolean'],
        ]);

        $phone = PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'Enter a valid 10-digit Indian mobile number.']);
        }
        if (Customer::where('phone', $phone)->when($customer, fn ($q) => $q->whereKeyNot($customer->id))->exists()) {
            throw ValidationException::withMessages(['phone' => 'A customer with this mobile number already exists.']);
        }
        $data['phone'] = $phone;
        $data['whatsapp_updates_consent'] = (bool) ($data['whatsapp_updates_consent'] ?? false);
        $data['marketing_consent'] = (bool) ($data['marketing_consent'] ?? false);

        return $data;
    }
}

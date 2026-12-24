<?php

namespace App\Http\Middleware;

use App\Models\Appointment;
use App\Models\MessageLog;
use App\Services\SalonSettings;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'salon' => fn () => app(SalonSettings::class)->publicProfile(),
            'auth' => [
                'user' => $user ? $user->only('id', 'name', 'email') : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'whatsapp' => fn () => $request->session()->get('whatsapp'),
            ],
            // Sidebar badges, staff only.
            'adminCounts' => fn () => $user ? [
                'pending' => Appointment::where('status', Appointment::PENDING)->count(),
                'outbox' => MessageLog::whereIn('status', ['queued', 'prepared'])->count(),
            ] : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}

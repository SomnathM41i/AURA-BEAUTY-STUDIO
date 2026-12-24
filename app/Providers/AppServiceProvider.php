<?php

namespace App\Providers;

use App\Services\SalonSettings;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(SalonSettings::class);
    }

    public function boot(): void
    {
        // Public booking endpoints: generous for browsing slots, strict for submissions.
        RateLimiter::for('booking-submit', fn (Request $r) => Limit::perMinute(6)->by($r->ip()));
        RateLimiter::for('booking-lookup', fn (Request $r) => Limit::perMinute(120)->by($r->ip()));
    }
}

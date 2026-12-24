<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Demo staff account. Change the password before any real use.
        User::updateOrCreate(['email' => env('DEMO_ADMIN_EMAIL', 'owner@aura-demo.test')], [
            'name' => 'Salon Owner',
            'password' => env('DEMO_ADMIN_PASSWORD', 'AuraDemo@2026'),
            'email_verified_at' => now(),
        ]);

        $this->call(SalonContentSeeder::class);

        if (config('salon.demo_mode')) {
            $this->call(DemoDataSeeder::class);
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * LOCAL DEMO ONLY: a ready-to-use approved seller.
 * Login: demo.farmer@farmlinked.test / DemoFarmer#2026
 * Run:   php artisan db:seed --class=DemoFarmerSeeder
 */
class DemoFarmerSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local'), 403, 'Demo accounts are for local use only.');

        // forceFill: role, seller_status and email_verified_at are not mass assignable
        User::firstOrNew(['email' => 'demo.farmer@farmlinked.test'])->forceFill([
            'name' => 'Demo Farmer',
            'password' => Hash::make('DemoFarmer#2026'),
            'role' => 'farmer',
            'seller_status' => 'approved',
            'email_verified_at' => now(),
            'terms_accepted_at' => now(),
            'pickup_address' => 'Mabuhay Avenue, Mabuhay City, Cavite',
            'pickup_note' => 'Saturdays 8-11am (demo data)',
        ])->save();
    }
}

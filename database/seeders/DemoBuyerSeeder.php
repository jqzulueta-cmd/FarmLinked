<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * LOCAL DEMO ONLY: a plain buyer, e.g. to try "Apply as courier" at /deliver/apply.
 * Login: buyer@farmlinked.test / DemoBuyer#2026
 * Run:   php artisan db:seed --class=DemoBuyerSeeder
 */
class DemoBuyerSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local'), 403, 'Demo accounts are for local use only.');

        $buyer = User::firstOrNew(['email' => 'buyer@farmlinked.test']);
        $buyer->forceFill([
            'name' => 'Juan Buyer',
            'phone' => '09181234567',
            'password' => 'DemoBuyer#2026', // "hashed" cast stores it as bcrypt
            'role' => 'buyer',
            'email_verified_at' => now(),
            'terms_accepted_at' => now(),
            'suspended_at' => null,
        ])->save();
    }
}

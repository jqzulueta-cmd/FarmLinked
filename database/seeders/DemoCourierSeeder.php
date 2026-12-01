<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * LOCAL DEMO ONLY: a ready-to-use courier (sees only My deliveries at /courier).
 * Login: courier@farmlinked.test / DemoCourier#2026
 * Run:   php artisan db:seed --class=DemoCourierSeeder
 */
class DemoCourierSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local'), 403, 'Demo accounts are for local use only.');

        $courier = User::firstOrNew(['email' => 'courier@farmlinked.test']);
        $courier->forceFill([
            'name' => 'Rider Ramon',
            'phone' => '09171234567',
            'password' => 'DemoCourier#2026', // "hashed" cast stores it as bcrypt
            'role' => 'courier',
            'email_verified_at' => now(),
            'terms_accepted_at' => now(),
            'suspended_at' => null,
        ])->save();
    }
}

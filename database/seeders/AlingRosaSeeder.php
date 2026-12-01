<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * LOCAL DEMO ONLY: known password for the Aling Rosa Farm seller account (only the password changes).
 * Login: farmer@farmlinked.test / AlingRosa#2026
 * Run:   php artisan db:seed --class=AlingRosaSeeder
 */
class AlingRosaSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local'), 403, 'Demo accounts are for local use only.');

        User::where('email', 'farmer@farmlinked.test')->firstOrFail()
            ->forceFill(['password' => 'AlingRosa#2026', 'suspended_at' => null])->save(); // "hashed" cast stores it as bcrypt
    }
}

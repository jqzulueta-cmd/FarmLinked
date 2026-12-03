<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        // Credentials come from .env, never from the repo. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters).
        $email = env('ADMIN_EMAIL');
        $password = env('ADMIN_PASSWORD');

        if (! $email || ! $password || strlen($password) < 12) {
            $this->command?->error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in .env first. Admin not created.');

            return;
        }

        // forceFill: role and email_verified_at are not mass assignable
        User::firstOrNew(['email' => $email])->forceFill([
            'name' => 'Admin',
            'password' => Hash::make($password),
            'role' => 'admin',
            'email_verified_at' => now(),
        ])->save();
    }
}

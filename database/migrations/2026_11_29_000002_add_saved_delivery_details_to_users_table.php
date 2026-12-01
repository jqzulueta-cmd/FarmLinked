<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // the buyer's saved delivery details: map pin + house number / landmark, so checkout comes filled in
        Schema::table('users', function (Blueprint $table) {
            $table->decimal('address_lat', 10, 7)->nullable();
            $table->decimal('address_lng', 10, 7)->nullable();
            $table->string('landmark', 150)->nullable();
        });

        // the welcome setup is for new buyers only, so accounts that already exist are not asked
        DB::table('users')->whereNull('terms_accepted_at')->update(['onboarding_skipped_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['address_lat', 'address_lng', 'landmark']);
        });
    }
};

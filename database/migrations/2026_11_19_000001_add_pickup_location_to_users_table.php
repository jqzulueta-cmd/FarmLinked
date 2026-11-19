<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Where a seller meets buyers for pickup, plus a short note (day, time, landmark)
        Schema::table('users', function (Blueprint $table) {
            $table->string('pickup_address', 500)->nullable();
            $table->string('pickup_note', 300)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['pickup_address', 'pickup_note']);
        });
    }
};

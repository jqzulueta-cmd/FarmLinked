<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payouts', fn (Blueprint $t) => $t->string('delivery_photo_path')->nullable());
        Schema::table('disputes', fn (Blueprint $t) => $t->string('photo_path')->nullable());
        Schema::table('users', fn (Blueprint $t) => $t->timestamp('deactivated_at')->nullable()); // courier switched off by their seller
    }

    public function down(): void
    {
        Schema::table('payouts', fn (Blueprint $t) => $t->dropColumn('delivery_photo_path'));
        Schema::table('disputes', fn (Blueprint $t) => $t->dropColumn('photo_path'));
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('deactivated_at'));
    }
};

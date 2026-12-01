<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // a seller's own delivery rules; null = the platform default
            $table->decimal('delivery_min_kg', 8, 2)->nullable();
            $table->decimal('delivery_max_km', 8, 2)->nullable();
            // the seller who added this courier; null = a shared courier any seller can use
            $table->foreignId('courier_seller_id')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('courier_seller_id');
            $table->dropColumn(['delivery_min_kg', 'delivery_max_km']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $t) {
            $t->renameColumn('price_per_kg', 'unit_price');
        });

        Schema::table('order_items', function (Blueprint $t) {
            $t->decimal('base_qty', 12, 3)->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $t) {
            $t->dropColumn('base_qty');
        });

        Schema::table('order_items', function (Blueprint $t) {
            $t->renameColumn('unit_price', 'price_per_kg');
        });
    }
};
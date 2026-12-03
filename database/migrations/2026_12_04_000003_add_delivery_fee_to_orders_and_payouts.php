<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// delivery fee charged to the buyer; on a payout it is part of gross (refunded with it) but carries no commission
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', fn (Blueprint $t) => $t->decimal('delivery_fee', 10, 2)->default(0));
        Schema::table('payouts', fn (Blueprint $t) => $t->decimal('delivery_fee', 10, 2)->default(0));
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $t) => $t->dropColumn('delivery_fee'));
        Schema::table('payouts', fn (Blueprint $t) => $t->dropColumn('delivery_fee'));
    }
};

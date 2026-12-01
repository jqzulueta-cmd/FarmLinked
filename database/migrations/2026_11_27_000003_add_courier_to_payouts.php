<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Courier (role = courier) who carries one seller's part of a delivery order, like Barista Byte's deliveries.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payouts', function (Blueprint $t) {
            $t->foreignId('courier_id')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('delivered_at')->nullable(); // courier dropped it off; the buyer still confirms receipt
            $t->string('delivery_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payouts', function (Blueprint $t) {
            $t->dropConstrainedForeignId('courier_id');
            $t->dropColumn(['delivered_at', 'delivery_note']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $t) {
            $t->string('fulfillment')->default('delivery'); // delivery | pickup
            $t->string('payment_proof')->nullable();
            $t->string('payment_reference')->nullable();
            $t->string('payment_note')->nullable();
            $t->timestamp('paid_at')->nullable();
        });

        Schema::table('order_items', function (Blueprint $t) {
            $t->foreignId('seller_id')->nullable()->constrained('users')->nullOnDelete();
        });

        Schema::create('payouts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('seller_id')->constrained('users')->cascadeOnDelete();
            $t->decimal('gross', 12, 2);
            $t->decimal('commission', 12, 2);
            $t->decimal('net', 12, 2);
            $t->string('mode');   // release = pay the farmer, collect = collect commission from the farmer
            $t->string('status'); // awaiting_payment, holding, released, commission_due, collected
            $t->string('reference')->nullable();
            $t->timestamp('done_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payouts');

        Schema::table('order_items', function (Blueprint $t) {
            $t->dropConstrainedForeignId('seller_id');
        });

        Schema::table('orders', function (Blueprint $t) {
            $t->dropColumn(['fulfillment', 'payment_proof', 'payment_reference', 'payment_note', 'paid_at']);
        });
    }
};
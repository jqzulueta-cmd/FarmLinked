<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Append-only trail of every money / fulfillment step (billing breakdown, payment routing, payouts, commission)
        Schema::create('billing_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('payout_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('event');
            $t->decimal('amount', 12, 2)->nullable();
            $t->string('note', 300)->nullable();
            $t->timestamp('created_at')->useCurrent();
        });

        Schema::table('payouts', function (Blueprint $t) {
            $t->timestamp('received_at')->nullable(); // buyer confirmed (or auto-confirmed) the order arrived
        });
    }

    public function down(): void
    {
        Schema::table('payouts', fn (Blueprint $t) => $t->dropColumn('received_at'));
        Schema::dropIfExists('billing_logs');
    }
};

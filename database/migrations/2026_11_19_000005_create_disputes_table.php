<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One dispute = one seller's part of an order (a payout). open -> refunded | rejected, or escalated to admin first.
        Schema::create('disputes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('payout_id')->constrained()->cascadeOnDelete();
            $t->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('seller_id')->constrained('users')->cascadeOnDelete();
            $t->string('reason');                         // not_received | wrong_item | damaged | quality | other
            $t->text('details');
            $t->string('status')->default('open');        // open | escalated | refunded | rejected
            $t->text('seller_response')->nullable();
            $t->text('resolution_note')->nullable();
            $t->string('resolved_by')->nullable();        // seller | admin
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('disputes');
    }
};

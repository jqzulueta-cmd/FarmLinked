<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// A buyer asking to cancel one seller's part after the seller accepted; the seller approves or declines.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payouts', function (Blueprint $t) {
            $t->timestamp('cancel_requested_at')->nullable();
            $t->string('cancel_reason', 500)->nullable();
            $t->timestamp('cancel_declined_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payouts', function (Blueprint $t) {
            $t->dropColumn(['cancel_requested_at', 'cancel_reason', 'cancel_declined_at']);
        });
    }
};

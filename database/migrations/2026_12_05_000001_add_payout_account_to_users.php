<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// where the admin sends a seller's money (GCash or bank); the number is stored encrypted (text: ciphertext is long)
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('payout_method', 10)->nullable();
            $t->string('payout_name', 100)->nullable();
            $t->string('payout_bank', 60)->nullable();
            $t->text('payout_number')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['payout_method', 'payout_name', 'payout_bank', 'payout_number']));
    }
};

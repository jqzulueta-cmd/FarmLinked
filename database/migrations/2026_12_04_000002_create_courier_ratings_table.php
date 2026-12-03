<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// the buyer's 1-5 stars for the courier who brought one seller's part of an order; one per delivery
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courier_ratings', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payout_id')->unique()->constrained()->cascadeOnDelete();
            $t->foreignId('courier_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $t->unsignedTinyInteger('rating');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courier_ratings');
    }
};

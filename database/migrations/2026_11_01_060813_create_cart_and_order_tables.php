<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cart_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->string('unit')->default('kg');
            $t->unsignedInteger('quantity')->default(1);
            $t->timestamps();
            $t->unique(['user_id', 'product_id']);
        });

        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->decimal('total_kg', 10, 2);
            $t->decimal('total', 12, 2);
            $t->text('address');
            $t->string('phone');
            $t->string('status')->default('pending');
            $t->string('payment_status')->default('unpaid');
            $t->timestamps();
        });

        Schema::create('order_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name');
            $t->string('unit');
            $t->unsignedInteger('quantity');
            $t->decimal('kg', 10, 2);
            $t->decimal('price_per_kg', 10, 2);
            $t->decimal('subtotal', 12, 2);
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cart_items');
    }
};
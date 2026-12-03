<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// stock had 2 decimals while order_items.base_qty has 3: units like "bundle = 0.125 kg" made stock drift on every sale and restock
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', fn (Blueprint $t) => $t->decimal('stock', 12, 3)->default(0)->change());
    }

    public function down(): void
    {
        Schema::table('products', fn (Blueprint $t) => $t->decimal('stock', 10, 2)->default(0)->change());
    }
};

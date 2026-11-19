<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->string('category')->nullable();
            $t->decimal('kg_per_base', 10, 3)->default(1);
            $t->json('unit_options')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->dropColumn(['category', 'kg_per_base', 'unit_options']);
        });
    }
};
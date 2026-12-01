<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Matches the IPT flow doc: admin-set delivery rules, farm coordinates for the distance check, and user/listing reports.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $t) {
            $t->string('key')->primary();
            $t->string('value');
        });

        Schema::table('users', function (Blueprint $t) {
            $t->decimal('pickup_lat', 10, 7)->nullable();
            $t->decimal('pickup_lng', 10, 7)->nullable();
            $t->timestamp('suspended_at')->nullable();
        });

        Schema::create('reports', function (Blueprint $t) {
            $t->id();
            $t->foreignId('reporter_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete(); // the reported user (or the listing's seller)
            $t->foreignId('product_id')->nullable()->constrained()->nullOnDelete(); // set when a listing is reported
            $t->string('reason');
            $t->text('details')->nullable();
            $t->string('status')->default('open'); // open | dismissed | warned | hidden | suspended
            $t->text('admin_note')->nullable();
            $t->timestamp('handled_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['pickup_lat', 'pickup_lng', 'suspended_at']));
        Schema::dropIfExists('settings');
    }
};

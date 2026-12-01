<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // when the user deleted their account; the row stays (anonymized) so the admin can still trace its orders
        Schema::table('users', fn (Blueprint $table) => $table->timestamp('account_deleted_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('account_deleted_at'));
    }
};

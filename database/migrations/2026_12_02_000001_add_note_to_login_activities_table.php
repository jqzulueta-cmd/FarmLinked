<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // who a 'deleted' row was about: the account is gone or anonymized by then
        if (Schema::hasTable('login_activities') && ! Schema::hasColumn('login_activities', 'note')) {
            Schema::table('login_activities', fn (Blueprint $table) => $table->string('note')->nullable()->after('status'));
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('login_activities', 'note')) {
            Schema::table('login_activities', fn (Blueprint $table) => $table->dropColumn('note'));
        }
    }
};

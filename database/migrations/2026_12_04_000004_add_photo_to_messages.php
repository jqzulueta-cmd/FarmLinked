<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// one photo per chat message (private file, served by PhotoController::message)
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', fn (Blueprint $t) => $t->string('photo_path')->nullable());
    }

    public function down(): void
    {
        Schema::table('messages', fn (Blueprint $t) => $t->dropColumn('photo_path'));
    }
};

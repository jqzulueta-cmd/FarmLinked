<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// users.seller_status now always follows role + seller_applications (one approval path).
return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('role', 'farmer')->update(['seller_status' => 'approved']);

        // latest application decides for everyone who is not a farmer yet
        $latest = DB::table('seller_applications')->orderBy('id')->get()->keyBy('user_id');
        foreach ($latest as $userId => $a) {
            DB::table('users')->where('id', $userId)->where('role', '!=', 'farmer')->update(['seller_status' => $a->status]);
        }
    }

    public function down(): void
    {
        // data sync only, nothing to undo
    }
};

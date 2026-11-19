<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FollowController extends Controller
{
    public function toggle(Request $request, User $farmer)
    {
        abort_unless($farmer->role === 'farmer' && $farmer->id !== $request->user()->id, 403);

        $q = DB::table('follows')->where(['user_id' => $request->user()->id, 'farmer_id' => $farmer->id]);
        $q->exists() ? $q->delete() : DB::table('follows')->insert([
            'user_id' => $request->user()->id, 'farmer_id' => $farmer->id, 'created_at' => now(), 'updated_at' => now(),
        ]);

        return back();
    }
}

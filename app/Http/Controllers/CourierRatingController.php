<?php

namespace App\Http\Controllers;

use App\Models\Payout;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CourierRatingController extends Controller
{
    /** Buyer rates the courier of a delivery they confirmed. Once only (unique payout_id), so a double click adds nothing. */
    public function store(Request $request, Payout $payout)
    {
        abort_unless($payout->order->user_id === $request->user()->id, 403);
        abort_unless($payout->courier_id && $payout->received_at && $payout->status !== 'refunded', 422, 'You can rate the courier after you confirm you received the order.');

        $rating = $request->validate(['rating' => ['required', 'integer', 'between:1,5']])['rating'];

        DB::table('courier_ratings')->insertOrIgnore([
            'payout_id' => $payout->id, 'courier_id' => $payout->courier_id, 'buyer_id' => $request->user()->id,
            'rating' => $rating, 'created_at' => now(), 'updated_at' => now(),
        ]);

        return back();
    }
}

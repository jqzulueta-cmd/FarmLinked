<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Sellers
{
    /** Seller suspended, revoked or deleted: take their listings down and refund orders they never accepted. */
    public static function shutDown(int $sellerId, ?int $actorId, string $why): void
    {
        \App\Models\Product::where('user_id', $sellerId)->where('status', 'active')->update(['status' => 'hidden']);

        \App\Models\Payout::where('seller_id', $sellerId)->where('fulfillment_status', 'pending')->whereIn('status', ['holding', 'commission_due'])->get()
            ->each(fn ($p) => Refunds::rejectPayout($p, $actorId, $why, 'seller_removed'));
    }

    /** Rating, review count and "Top seller" flag per farmer id (hidden reviews ignored). */
    public static function stats(iterable $ids): array
    {
        $rows = DB::table('reviews')->where('is_hidden', false)->whereIn('farmer_id', collect($ids)->unique())
            ->groupBy('farmer_id')->selectRaw('farmer_id, avg(rating) as r, count(*) as c')->get()->keyBy('farmer_id');

        return $rows->map(fn ($x) => [
            'rating' => round((float) $x->r, 1),
            'reviews' => (int) $x->c,
            'top' => $x->c >= 3 && $x->r >= 4.5,
        ])->all();
    }

    /** Same, for products. */
    public static function productStats(iterable $ids): array
    {
        return DB::table('reviews')->where('is_hidden', false)->whereIn('product_id', collect($ids)->unique())
            ->groupBy('product_id')->selectRaw('product_id, avg(rating) as r, count(*) as c')->get()
            ->mapWithKeys(fn ($x) => [$x->product_id => ['rating' => round((float) $x->r, 1), 'reviews' => (int) $x->c]])->all();
    }
}

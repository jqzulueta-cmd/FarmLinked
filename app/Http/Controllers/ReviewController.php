<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReviewController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'order_id' => ['required', 'integer'],
            'product_id' => ['required', 'integer'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        // only the buyer of a shipped order can review a product in it, once
        $order = Order::where('id', $data['order_id'])->where('user_id', $request->user()->id)->firstOrFail();
        abort_unless($order->items()->where('product_id', $data['product_id'])->exists(), 403);
        $product = Product::findOrFail($data['product_id']);
        // reviews come after the buyer confirmed they received this seller's part
        abort_unless($order->payouts()->where('seller_id', $product->user_id)->whereNotNull('received_at')->exists(), 403, 'Confirm you received the order before reviewing it.');

        DB::table('reviews')->insertOrIgnore([
            'reviewer_id' => $request->user()->id,
            'farmer_id' => $product->user_id,
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => $data['rating'],
            'comment' => $data['comment'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back();
    }

    public function farmer(Request $request)
    {
        abort_unless($request->user()->role === 'farmer', 403);

        $rows = DB::table('reviews')
            ->join('users', 'users.id', '=', 'reviews.reviewer_id')
            ->leftJoin('products', 'products.id', '=', 'reviews.product_id')
            ->where('reviews.farmer_id', $request->user()->id)->where('is_hidden', false)
            ->latest('reviews.created_at')
            ->get(['reviews.id', 'rating', 'comment', 'reviews.created_at', 'users.name as reviewer', 'products.name as product']);

        return Inertia::render('farmer/reviews', [
            'reviews' => $rows,
            'average' => round((float) $rows->avg('rating'), 1),
        ]);
    }

    /* One website review per user; sending again edits it */
    public function storePlatform(Request $request)
    {
        abort_if($request->user()->role === 'admin', 403);

        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::table('platform_reviews')->updateOrInsert(
            ['user_id' => $request->user()->id],
            [
                'rating' => $data['rating'],
                'comment' => $data['comment'] ?? null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        return back();
    }
}

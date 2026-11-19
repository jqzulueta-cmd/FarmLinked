<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\Delivery;
use App\Support\Sellers;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ShopController extends Controller
{
    public function show(Request $request, Product $product)
    {
        $me = $request->user()->id;
        $seller = Sellers::stats([$product->user_id])[$product->user_id] ?? null;

        // orders of mine that shipped this product and that I have not reviewed yet
        $reviewOrder = DB::table('orders')->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.user_id', $me)->where('orders.status', 'shipped')->where('order_items.product_id', $product->id)
            ->whereNotExists(fn ($q) => $q->from('reviews')->whereColumn('reviews.order_id', 'orders.id')->where('reviews.product_id', $product->id))
            ->value('orders.id');

        return Inertia::render('product-show', [
            'farmerId' => $product->user_id,
            'seller' => $seller,
            'following' => DB::table('follows')->where(['user_id' => $me, 'farmer_id' => $product->user_id])->exists(),
            'wished' => DB::table('wishlists')->where(['user_id' => $me, 'product_id' => $product->id])->exists(),
            'reviewOrderId' => $reviewOrder,
            'reviews' => DB::table('reviews')->join('users', 'users.id', '=', 'reviews.reviewer_id')
                ->where('product_id', $product->id)->where('is_hidden', false)->latest('reviews.created_at')->limit(20)
                ->get(['rating', 'comment', 'reviews.created_at', 'users.name as reviewer']),
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'description' => $product->description,
                'category' => $product->category,
                'unit' => $product->unit,
                'price' => (float) $product->price,
                'stock' => (float) $product->stock,
                'harvest_date' => $product->harvest_date
                    ? Carbon::parse($product->harvest_date)->format('M j, Y')
                    : null,
                'photo' => $product->photo_url,
                'farmer' => $product->user?->name,
                'posted' => $product->created_at->diffForHumans(),
                'units' => $product->unitList(),
            ],
            'distanceKm' => Delivery::DISTANCE_KM,
        ]);
    }
}
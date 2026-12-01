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
        abort_if($product->status === 'removed' && $product->user_id !== $me, 404); // taken down by the admin after a report
        abort_if($product->status !== 'active', 404); // hidden or removed
        abort_if($product->best_before && $product->best_before->isPast(), 404); // expired
        $seller = Sellers::stats([$product->user_id])[$product->user_id] ?? null;

        // my orders of this product that I confirmed receiving and have not reviewed yet
        $reviewOrder = DB::table('orders')->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->join('payouts', fn ($j) => $j->on('payouts.order_id', '=', 'orders.id')->where('payouts.seller_id', $product->user_id))
            ->where('orders.user_id', $me)->whereNotNull('payouts.received_at')->where('order_items.product_id', $product->id)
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
                'preorder' => $product->preOrderDate(),
                'photo' => $product->photo_url,
                'farmer' => $product->user?->name,
                'posted' => $product->created_at->diffForHumans(),
                'units' => $product->unitList(),
            ],
            'needKg' => Delivery::rules($product->user)['min_kg'],
            'stepKm' => Delivery::rules($product->user)['max_km'],
        ]);
    }
}
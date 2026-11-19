<?php

namespace App\Http\Controllers;

use App\Models\OrderItem;
use App\Models\Product;
use Inertia\Inertia;

class LandingController extends Controller
{
    public function __invoke()
    {
        $products = Product::with('farmer:id,name')->where('status', 'active')->where('stock', '>', 0)->latest()->limit(8)->get();

        // how much of each crop is already reserved (sold / (sold + still available)); cancelled orders do not count
        $sold = OrderItem::whereIn('product_id', $products->pluck('id'))
            ->whereHas('order', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->selectRaw('product_id, sum(base_qty) as sold')->groupBy('product_id')->pluck('sold', 'product_id');

        return Inertia::render('welcome', [
            'crops' => $products->map(function (Product $p) use ($sold) {
                $s = (float) ($sold[$p->id] ?? 0);

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'category' => $p->category,
                    'price' => (float) $p->price,
                    'unit' => $p->unit,
                    'stock' => (float) $p->stock,
                    'reserved' => $s + (float) $p->stock > 0 ? (int) round($s / ($s + (float) $p->stock) * 100) : 0,
                    'weeks' => $p->harvest_date && $p->harvest_date->isFuture() ? (int) max(1, ceil(now()->diffInDays($p->harvest_date) / 7)) : null,
                    'farmer' => $p->farmer?->name,
                    'photo' => $p->photoUrl(),
                ];
            }),
        ]);
    }
}

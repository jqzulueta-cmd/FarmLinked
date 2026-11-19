<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class WishlistController extends Controller
{
    public function index(Request $request)
    {
        $products = Product::with('farmer:id,name')->where('status', 'active')
            ->whereIn('id', DB::table('wishlists')->where('user_id', $request->user()->id)->pluck('product_id'))
            ->latest()->get()
            ->map(fn (Product $p) => [
                'id' => $p->id, 'name' => $p->name, 'price' => (float) $p->price, 'unit' => $p->unit,
                'stock' => (float) $p->stock, 'photo' => $p->photoUrl(), 'farmer' => $p->farmer?->name,
            ]);

        return Inertia::render('wishlist', ['products' => $products]);
    }

    public function toggle(Request $request, Product $product)
    {
        $q = DB::table('wishlists')->where(['user_id' => $request->user()->id, 'product_id' => $product->id]);
        $q->exists() ? $q->delete() : DB::table('wishlists')->insert([
            'user_id' => $request->user()->id, 'product_id' => $product->id, 'created_at' => now(), 'updated_at' => now(),
        ]);

        return back(); // Inertia re-renders the page with the new heart state
    }
}

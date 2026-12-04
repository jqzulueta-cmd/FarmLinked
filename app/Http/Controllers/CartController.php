<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CartController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('cart', [...CartItem::summaryFor($request->user()->id), 'notice' => session('notice')]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'unit' => ['required', 'string'],
            'quantity' => ['required', 'integer', 'min:1'],
            'next' => ['nullable', 'in:cart,checkout'],
        ]);

        $product = Product::findOrFail($data['product_id']);
        abort_if($product->status === 'removed', 404);

        // NEW: sellers cannot buy their own product
        if ((int) $product->user_id === (int) $request->user()->id) {
            return back()->withErrors(['quantity' => 'You cannot buy your own product.']);
        }

        $info = $product->unitInfo($data['unit']);

        if (! $info) {
            return back()->withErrors(['quantity' => 'This product is not sold in that unit.']);
        }

        $item = CartItem::firstOrNew(['user_id' => $request->user()->id, 'product_id' => $product->id]);
        // "Add to cart" again adds to what is already there (same unit); "Continue to payment" buys exactly what was picked
        $adding = ($data['next'] ?? 'cart') === 'cart' && $item->exists && $item->unit === $data['unit'];
        $quantity = $adding ? $item->quantity + $data['quantity'] : $data['quantity'];

        if ($quantity > $info['max']) {
            return back()->withErrors(['quantity' => $adding
                ? "You already have {$item->quantity} {$data['unit']} in your cart. Only {$info['max']} {$data['unit']} available."
                : "Only {$info['max']} {$data['unit']} available."]);
        }

        $item->fill(['unit' => $data['unit'], 'quantity' => $quantity])->save();

        return redirect(($data['next'] ?? 'cart') === 'checkout' ? '/checkout' : '/cart');
    }

    public function update(Request $request, CartItem $item)
    {
        abort_unless($item->user_id === $request->user()->id, 403);

        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1']]);
        $info = $item->product->unitInfo($item->unit);

        if (! $info || $data['quantity'] > $info['max']) {
            return back()->withErrors(['quantity' => 'Not enough stock.']);
        }

        $item->update($data);

        return back();
    }

    public function destroy(Request $request, CartItem $item)
    {
        abort_unless($item->user_id === $request->user()->id, 403);
        $item->delete();

        return back();
    }
}
<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    /* Live suggestions for the search box in the top bar: a few matching products and farmers */
    public function suggest(Request $request): JsonResponse
    {
        $q = trim((string) ($request->validate(['q' => ['nullable', 'string', 'max:60']])['q'] ?? ''));
        if ($q === '') {
            return response()->json(['products' => [], 'farmers' => []]);
        }

        // % and _ typed by the user are ordinary letters, not wildcards; the value itself is bound, never glued into SQL
        $like = '%' . addcslashes($q, '%_\\') . '%';

        // same products Home shows: active, in stock and not past best-before
        $products = Product::with('farmer:id,name')
            ->where('status', 'active')
            ->where('stock', '>', 0)
            ->where(fn ($w) => $w->whereNull('best_before')->orWhere('best_before', '>=', now()->toDateString()))
            ->where(fn ($w) => $w->where('name', 'like', $like)
                ->orWhere('category', 'like', $like)
                ->orWhereHas('farmer', fn ($f) => $f->where('name', 'like', $like)))
            ->latest()
            ->limit(5)
            ->get();

        // same farmers as the Farmers page (not yourself)
        $farmers = User::where('role', 'farmer')
            ->where('id', '!=', $request->user()->id)
            ->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('address', 'like', $like))
            ->orderBy('name')
            ->limit(3)
            ->get(['id', 'name', 'address']);

        return response()->json([
            'products' => $products->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'farmer' => $p->farmer?->name,
                'price' => (float) $p->price,
                'unit' => $p->unit,
                'photo' => $p->photoUrl(),
            ]),
            'farmers' => $farmers->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'place' => $u->address]),
        ]);
    }
}

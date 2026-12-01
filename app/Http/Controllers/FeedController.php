<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\SellerApplication;
use App\Support\Sellers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class FeedController extends Controller
{
    public function index(Request $request): Response|\Illuminate\Http\RedirectResponse
    {
        $user = $request->user();
        if ($user->role === 'courier') {
            return redirect('/courier'); // couriers have their own portal, not the shop
        }
        $application = SellerApplication::where('user_id', $user->id)->latest()->first();

        $status = $user->role === 'farmer' ? 'approved' : $application?->status;

        $wished = DB::table('wishlists')->where('user_id', $user->id)->pluck('product_id')->all();

        $list = Product::with('farmer:id,name')
            ->where('status', 'active')
            ->where('stock', '>', 0)
            ->latest()
            ->limit(30)
            ->get();

        $seller = Sellers::stats($list->pluck('user_id'));
        $prod = Sellers::productStats($list->pluck('id'));

        $products = $list->map(fn (Product $p) => [
                'mine' => $p->user_id === $user->id,
                'wished' => in_array($p->id, $wished),
                'rating' => $prod[$p->id]['rating'] ?? null,
                'reviews' => $prod[$p->id]['reviews'] ?? 0,
                'top_seller' => $seller[$p->user_id]['top'] ?? false,
                'id' => $p->id,
                'name' => $p->name,
                'description' => $p->description,
                'category' => $p->category,
                'price' => (float) $p->price,
                'unit' => $p->unit,
                'stock' => (float) $p->stock,
                'harvest_date' => $p->harvest_date?->format('M d, Y'),
                'photo' => $p->photoUrl(),
                'farmer' => $p->farmer?->name,
                'posted' => $p->created_at->diffForHumans(),
            ]);

        return Inertia::render('dashboard', [
            'products' => $products,
            'sellerStatus' => $status,
            'rejectionNote' => $status === 'rejected' ? $application?->admin_note : null,
        ]);
    }
}
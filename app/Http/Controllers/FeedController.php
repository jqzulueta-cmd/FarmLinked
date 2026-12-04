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

        // a revoked seller keeps the old "approved" application as history, but is only a buyer again
        $status = $user->role === 'farmer' ? 'approved' : ($application?->status === 'approved' ? null : $application?->status);

        return Inertia::render('dashboard', [
            'products' => fn () => $this->products($user),
            'canRateSite' => $user->role !== 'admin',
            'siteReview' => DB::table('platform_reviews')->where('user_id', $user->id)->first(['rating', 'comment']),
            'sellerStatus' => $status,
            'rejectionNote' => $status === 'rejected' ? $application?->admin_note : null,
            // courier applications only matter to plain buyers (one role per account)
            'courierStatus' => $user->role === 'buyer' && ! $status ? \App\Models\CourierApplication::where('user_id', $user->id)->latest()->value('status') : null,
        ]);
    }

    /** Shop cards. Lazy: the 10 s live refresh skips it (app-layout.tsx), since listings rarely change between page visits. */
    private function products(\App\Models\User $user)
    {
        $wished = DB::table('wishlists')->where('user_id', $user->id)->pluck('product_id')->all();

        $list = Product::with('farmer:id,name')
            ->where('status', 'active')
            ->where('stock', '>', 0)
            ->where(function ($q) {
                $q->whereNull('best_before')->orWhere('best_before', '>=', now()->toDateString());
            })
            ->latest()
            // shortcut: the page filters, counts and pages on the client, so it gets the newest 500; move filtering to the server past that
            ->limit(500)
            ->get();

        // pre-ordered and still waiting: not refunded and not shipped (same rule as the seller's harvest schedule)
        $reserved = DB::table('order_items')
            ->join('payouts', fn ($j) => $j->on('payouts.order_id', '=', 'order_items.order_id')->whereColumn('payouts.seller_id', 'order_items.seller_id'))
            ->whereIn('order_items.product_id', $list->pluck('id'))
            ->where('payouts.status', '!=', 'refunded')
            ->where('payouts.fulfillment_status', '!=', 'shipped')
            ->groupBy('order_items.product_id')
            ->selectRaw('order_items.product_id, sum(order_items.base_qty) as qty')
            ->pluck('qty', 'product_id');

        $seller = Sellers::stats($list->pluck('user_id'));
        $prod = Sellers::productStats($list->pluck('id'));

        return $list->map(fn (Product $p) => [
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
                'preorder' => $p->preOrderDate(),
                'harvest_sort' => $p->harvest_date?->toDateString(),
                'reserved_qty' => (float) ($reserved[$p->id] ?? 0),
                // share of this harvest already taken: reserved / (reserved + still available)
                'reserved_pct' => ($r = (float) ($reserved[$p->id] ?? 0)) > 0 ? (int) round($r / ($r + (float) $p->stock) * 100) : 0,
                'photo' => $p->photoUrl(),
                'farmer' => $p->farmer?->name,
                'posted' => $p->created_at->diffForHumans(),
            ]);
    }
}

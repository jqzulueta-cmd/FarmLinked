<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class AdminController extends Controller
{
    private function has(string $table): bool
    {
        return Schema::hasTable($table);
    }

    public function dashboard()
    {
        $farmers = User::where('seller_status', 'approved')->count();
        $buyers  = User::whereNotIn('role', ['admin', 'courier'])->where('seller_status', '!=', 'approved')->count();
        $couriers = User::where('role', 'courier')->where('seller_status', '!=', 'approved')->count();
        $pending = User::where('seller_status', 'pending')->count();
        $rejected = User::where('seller_status', 'rejected')->count();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'users'    => $farmers + $buyers + $couriers,
                'buyers'   => $buyers,
                'farmers'  => $farmers,
                'pending'  => $pending,
                'rejected' => $rejected,
                'logins'   => $this->has('login_activities') ? DB::table('login_activities')->where('status', 'success')->where('created_at', '>=', now('Asia/Manila')->startOfDay()->utc())->count() : 0,
                'failed'   => $this->has('login_activities') ? DB::table('login_activities')->where('status', 'failed')->where('created_at', '>=', now('Asia/Manila')->startOfDay()->utc())->count() : 0,
                // profit = 5% commission on paid / cash sales (refunds excluded); volume = sales those commissions came from
                'revenue'  => (float) Payout::whereIn('status', ['released', 'collected'])->sum('commission'),
                'unpaid'   => (float) Payout::whereIn('status', ['released', 'collected', 'commission_due'])->sum('gross'),
                'reviews'  => $this->has('platform_reviews') ? DB::table('platform_reviews')->where('is_hidden', false)->count() : 0,
                'rating'   => $this->has('platform_reviews') ? round((float) DB::table('platform_reviews')->where('is_hidden', false)->avg('rating'), 1) : 0,
            ],
            // last 6 months: sales that count (paid online or cash) and FarmLinked's commission from them
            'months' => (function () {
                $rows = Payout::whereIn('status', ['released', 'collected', 'commission_due'])->where('created_at', '>=', now()->subMonths(5)->startOfMonth())
                    ->get(['gross', 'commission', 'status', 'created_at']);

                return collect(range(5, 0))->map(function ($ago) use ($rows) {
                    $m = now()->subMonths($ago);
                    $in = $rows->filter(fn ($p) => $p->created_at->isSameMonth($m));

                    return [
                        'label' => $m->format('M'),
                        'sales' => round((float) $in->sum('gross'), 2),
                        'commission' => round((float) $in->whereIn('status', ['released', 'collected'])->sum('commission'), 2),
                    ];
                })->values();
            })(),
            'recentUsers' => User::where('role', '!=', 'admin')->latest()->take(6)
                ->get(['id', 'name', 'email', 'role', 'seller_status', 'created_at', 'suspended_at']),
            'recentLogins' => $this->has('login_activities')
                ? DB::table('login_activities')->leftJoin('users', 'users.id', '=', 'login_activities.user_id')
                    ->latest('login_activities.created_at')->take(5)
                    ->get(['users.name', 'login_activities.note', 'login_activities.status', 'login_activities.created_at'])
                : [],
        ]);
    }

    public function users(Request $request)
    {
        $s = $request->search;
        $base = User::where('role', '!=', 'admin')->whereNull('account_deleted_at')->when($s, fn ($q) =>
            $q->where(fn ($q) => $q->where('name', 'like', "%$s%")->orWhere('email', 'like', "%$s%")));

        return Inertia::render('admin/users', [
            'buyers'  => (clone $base)->where('role', '!=', 'courier')->where('seller_status', '!=', 'approved')->latest()
                            ->get(['id', 'name', 'email', 'seller_status', 'created_at', 'suspended_at']),
            'farmers' => (clone $base)->where('seller_status', 'approved')->latest()
                            ->get(['id', 'name', 'email', 'seller_status', 'created_at', 'suspended_at']),
            // view and suspend only: admins do not create or assign couriers
            'couriers' => (clone $base)->where('role', 'courier')->latest()
                            ->get(['id', 'name', 'email', 'seller_status', 'created_at', 'suspended_at']),
            // deleted accounts stay as anonymized rows; who they were is in the 'deleted' login activity line
            'deleted' => User::whereNotNull('account_deleted_at')
                ->leftJoin('login_activities as la', fn ($j) => $j->on('la.user_id', '=', 'users.id')->where('la.status', 'deleted'))
                ->when($s, fn ($q) => $q->where('la.note', 'like', "%$s%"))
                ->select(['users.id', 'users.role', 'users.created_at', 'users.account_deleted_at', 'la.note'])
                ->selectSub(DB::table('orders')->whereColumn('orders.user_id', 'users.id')->selectRaw('count(*)'), 'orders_count')
                ->selectSub(DB::table('payouts')->whereColumn('payouts.seller_id', 'users.id')->selectRaw('count(*)'), 'sales_count')
                ->latest('users.account_deleted_at')
                ->get(),
            'filters' => ['search' => $s],
        ]);
    }

    public function revoke(User $user)
    {
        abort_unless($user->role === 'farmer', 422, 'Only seller access can be removed here.'); // never demote an admin (or yourself) by accident

        $user->forceFill(['role' => 'buyer', 'seller_status' => 'none'])->save();
        \App\Support\Sellers::shutDown($user->id, request()->user()->id, 'Seller access removed by FarmLinked');

        return back();
    }

    public function loginActivity()
    {
        return Inertia::render('admin/login-activity', [
            'logs' => $this->has('login_activities')
                ? DB::table('login_activities')->leftJoin('users', 'users.id', '=', 'login_activities.user_id')
                    ->latest('login_activities.created_at')->take(100)
                    ->get(['login_activities.*', 'users.name', 'users.email'])
                    // mark the time as UTC so the browser shows it in local time
                    ->each(fn ($l) => $l->created_at = \Carbon\Carbon::parse($l->created_at, 'UTC')->toIso8601String())
                : [],
        ]);
    }

    public function reviews()
    {
        $rows = $this->has('platform_reviews')
            ? DB::table('platform_reviews')
                ->leftJoin('users', 'users.id', '=', 'platform_reviews.user_id')
                ->latest('platform_reviews.created_at')->take(100)
                ->get(['platform_reviews.*', 'users.name as reviewer'])
            : collect();

        // reviews buyers leave on products and their sellers
        $products = DB::table('reviews')
            ->leftJoin('users as r', 'r.id', '=', 'reviews.reviewer_id')
            ->leftJoin('users as f', 'f.id', '=', 'reviews.farmer_id')
            ->leftJoin('products', 'products.id', '=', 'reviews.product_id')
            ->latest('reviews.created_at')->take(100)
            ->get(['reviews.id', 'reviews.rating', 'reviews.comment', 'reviews.is_hidden', 'reviews.created_at', 'r.name as reviewer', 'f.name as seller', 'products.name as product']);

        return Inertia::render('admin/reviews', [
            'reviews' => $rows,
            'productReviews' => $products,
        ]);
    }

    public function toggleReview($id)
    {
        DB::table('platform_reviews')->where('id', $id)->update(['is_hidden' => DB::raw('NOT is_hidden')]);
        return back();
    }

    public function deleteReview($id)
    {
        DB::table('platform_reviews')->where('id', $id)->delete();
        return back();
    }

    // hidden reviews drop out of the product page, seller rating and the seller's Reviews page
    public function toggleProductReview($id)
    {
        DB::table('reviews')->where('id', $id)->update(['is_hidden' => DB::raw('NOT is_hidden')]);
        return back();
    }

    public function deleteProductReview($id)
    {
        DB::table('reviews')->where('id', $id)->delete();
        return back();
    }
}
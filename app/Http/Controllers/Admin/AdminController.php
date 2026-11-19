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
        $buyers  = User::where('role', '!=', 'admin')->where('seller_status', '!=', 'approved')->count();
        $pending = User::where('seller_status', 'pending')->count();
        $rejected = User::where('seller_status', 'rejected')->count();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'users'    => $farmers + $buyers,
                'buyers'   => $buyers,
                'farmers'  => $farmers,
                'pending'  => $pending,
                'rejected' => $rejected,
                'logins'   => $this->has('login_activities') ? DB::table('login_activities')->whereDate('created_at', today())->count() : 0,
                'failed'   => $this->has('login_activities') ? DB::table('login_activities')->where('status', 'failed')->whereDate('created_at', today())->count() : 0,
                // profit = 5% commission on paid / cash sales (refunds excluded); volume = sales those commissions came from
                'revenue'  => (float) Payout::whereIn('status', ['released', 'collected'])->sum('commission'),
                'unpaid'   => (float) Payout::whereIn('status', ['released', 'collected', 'commission_due'])->sum('gross'),
                'reviews'  => $this->has('reviews') ? DB::table('reviews')->count() : 0,
                'rating'   => $this->has('reviews') ? round((float) DB::table('reviews')->avg('rating'), 1) : 0,
            ],
            // latest pickup orders with the seller's meet-up point
            'pickups' => \App\Models\Payout::with(['seller', 'order.user:id,name'])
                ->whereHas('order', fn ($q) => $q->where('fulfillment', 'pickup'))
                ->where('status', '!=', 'awaiting_payment')->latest()->take(5)->get()
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'order' => 'FL-' . str_pad($p->order_id, 5, '0', STR_PAD_LEFT),
                    'buyer' => $p->order->user?->name,
                    'seller' => $p->seller?->name,
                    'status' => $p->fulfillment_status,
                    'address' => $p->seller?->pickup_address,
                    'note' => $p->seller?->pickup_note,
                ]),
            'recentUsers' => User::where('role', '!=', 'admin')->latest()->take(6)
                ->get(['id', 'name', 'email', 'seller_status', 'created_at']),
            'recentLogins' => $this->has('login_activities')
                ? DB::table('login_activities')->leftJoin('users', 'users.id', '=', 'login_activities.user_id')
                    ->latest('login_activities.created_at')->take(5)
                    ->get(['users.name', 'login_activities.status', 'login_activities.created_at'])
                : [],
        ]);
    }

    public function users(Request $request)
    {
        $s = $request->search;
        $base = User::where('role', '!=', 'admin')->when($s, fn ($q) =>
            $q->where(fn ($q) => $q->where('name', 'like', "%$s%")->orWhere('email', 'like', "%$s%")));

        return Inertia::render('admin/users', [
            'buyers'  => (clone $base)->where('seller_status', '!=', 'approved')->latest()
                            ->get(['id', 'name', 'email', 'seller_status', 'created_at']),
            'farmers' => (clone $base)->where('seller_status', 'approved')->latest()
                            ->get(['id', 'name', 'email', 'seller_status', 'created_at']),
            'filters' => ['search' => $s],
        ]);
    }

    public function revoke(User $user)
    {
        $user->forceFill(['role' => 'buyer', 'seller_status' => 'none'])->save();
        return back();
    }

    public function loginActivity()
    {
        return Inertia::render('admin/login-activity', [
            'logs' => $this->has('login_activities')
                ? DB::table('login_activities')->leftJoin('users', 'users.id', '=', 'login_activities.user_id')
                    ->latest('login_activities.created_at')->take(100)
                    ->get(['login_activities.*', 'users.name', 'users.email'])
                : [],
        ]);
    }

    public function reviews()
    {
        $rows = $this->has('reviews')
            ? DB::table('reviews')
                ->leftJoin('users as r', 'r.id', '=', 'reviews.reviewer_id')
                ->leftJoin('users as f', 'f.id', '=', 'reviews.farmer_id')
                ->latest('reviews.created_at')->take(100)
                ->get(['reviews.*', 'r.name as reviewer', 'f.name as farmer'])
            : collect();

        return Inertia::render('admin/reviews', [
            'reviews' => $rows,
            'average' => round((float) $rows->avg('rating'), 1),
        ]);
    }

    public function toggleReview($id)
    {
        DB::table('reviews')->where('id', $id)->update(['is_hidden' => DB::raw('NOT is_hidden')]);
        return back();
    }

    public function deleteReview($id)
    {
        DB::table('reviews')->where('id', $id)->delete();
        return back();
    }
}
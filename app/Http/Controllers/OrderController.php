<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Support\Billing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class OrderController extends Controller
{
    /* Buyer confirms the order arrived (completes it; the seller was already paid) */
    public function received(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $done = $order->payouts()->get()->map(fn ($p) => Billing::receive($p, $request->user()->id))->contains(true);
        abort_unless($done, 422, 'Nothing to confirm yet. Wait for the seller to ship or mark it ready.');

        return back();
    }

    public function index(Request $request)
    {
        $reviewed = DB::table('reviews')->where('reviewer_id', $request->user()->id)->get(['order_id', 'product_id'])
            ->map(fn ($r) => $r->order_id . '-' . $r->product_id)->all();

        $orders = Order::with('items')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(fn (Order $o) => [
                'can_review' => $o->status === 'shipped',
                'id' => $o->id,
                'number' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT),
                'placed' => $o->created_at->format('M j, Y g:i A'),
                'total' => (float) $o->total,
                'total_kg' => (float) $o->total_kg,
                'fulfillment' => $o->fulfillment,
                'pickup_points' => $o->fulfillment === 'pickup' ? $o->pickupPoints() : [],
                'status' => $o->status,
                'payment_method' => $o->payment_method,
                'payment_status' => $o->payment_status,
                'items' => $o->items->map(fn ($i) => [
                    'id' => $i->id,
                    'seller' => $o->sellerNames()[$i->seller_id] ?? 'Seller',
                    'name' => $i->name,
                    'unit' => $i->unit,
                    'quantity' => $i->quantity,
                    'product_id' => $i->product_id,
                    'reviewed' => in_array($o->id . '-' . $i->product_id, $reviewed),
                ]),
            ]);

        return Inertia::render('orders', ['orders' => $orders]);
    }
}
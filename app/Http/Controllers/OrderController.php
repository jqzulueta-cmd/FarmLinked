<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Support\Billing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class OrderController extends Controller
{
    /* Buyer confirms the order arrived: completes it and releases the held money to the seller */
    public function received(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $done = $order->payouts()->get()->map(fn ($p) => Billing::receive($p, $request->user()->id))->contains(true);
        abort_unless($done, 422, 'Nothing to confirm yet. Wait for the seller to ship or mark it ready.');

        return back();
    }

    /* Pre-orders = items bought before their harvest date */
    public function preOrders(Request $request)
    {
        $rows = DB::table('order_items')->join('orders', 'orders.id', '=', 'order_items.order_id')->join('products', 'products.id', '=', 'order_items.product_id')
            ->leftJoin('payouts', fn ($j) => $j->on('payouts.order_id', '=', 'orders.id')->whereColumn('payouts.seller_id', 'order_items.seller_id'))
            ->where('orders.user_id', $request->user()->id)->whereColumn('products.harvest_date', '>', DB::raw('DATE(orders.created_at)'))
            ->latest('orders.created_at')
            ->get(['order_items.id', 'order_items.order_id', 'order_items.name', 'order_items.quantity', 'order_items.unit', 'order_items.seller_id', 'products.harvest_date',
                'payouts.fulfillment_status', 'payouts.status as money', 'payouts.received_at']);
        $farms = \App\Models\User::whereIn('id', $rows->pluck('seller_id')->unique())->pluck('name', 'id');

        return Inertia::render('pre-orders', ['rows' => $rows->map(fn ($r) => [
            'id' => $r->id,
            'order_id' => $r->order_id,
            'number' => 'FL-' . str_pad($r->order_id, 5, '0', STR_PAD_LEFT),
            'crop' => $r->name,
            'farmer' => $farms[$r->seller_id] ?? 'Farmer',
            'qty' => "{$r->quantity} {$r->unit}",
            'ready' => \Carbon\Carbon::parse($r->harvest_date)->format('M j, Y'),
            'status' => match (true) {
                $r->money === 'refunded' => 'Cancelled',
                (bool) $r->received_at => 'Received',
                $r->fulfillment_status === 'shipped' => 'Ready',
                $r->fulfillment_status === 'confirmed' => 'Processing',
                default => 'Pending',
            },
        ])]);
    }

    public function index(Request $request)
    {
        $reviewed = DB::table('reviews')->where('reviewer_id', $request->user()->id)->get(['order_id', 'product_id'])
            ->map(fn ($r) => $r->order_id . '-' . $r->product_id)->all();

        $orders = Order::with(['items', 'payouts'])
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(fn (Order $o) => [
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
                    'can_review' => (bool) $o->payouts->firstWhere('seller_id', $i->seller_id)?->received_at, // only after the buyer confirmed receipt
                ]),
            ]);

        return Inertia::render('orders', ['orders' => $orders]);
    }
}
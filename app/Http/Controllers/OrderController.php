<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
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

    /* "Buy again": puts what is still on sale from an old order back in the buyer's cart */
    public function buyAgain(Request $request, Order $order)
    {
        $me = $request->user()->id;
        abort_unless($order->user_id === $me, 403);

        $added = 0;
        $skipped = [];
        DB::transaction(function () use ($order, $me, &$added, &$skipped) {
            foreach ($order->items()->with('product')->get() as $item) {
                $p = $item->product;
                $onSale = $p && $p->status === 'active' && (int) $p->user_id !== $me
                    && (! $p->best_before || $p->best_before->toDateString() >= now()->toDateString());
                $max = $onSale ? ($p->unitInfo($item->unit)['max'] ?? 0) : 0;
                if ($max < 1) {
                    $skipped[] = $item->name;
                    continue;
                }
                CartItem::updateOrCreate(
                    ['user_id' => $me, 'product_id' => $p->id],
                    ['unit' => $item->unit, 'quantity' => min($item->quantity, $max)]
                );
                if ($item->quantity > $max) {
                    $skipped[] = "{$item->name} (only {$max} left)";
                }
                $added++;
            }
        });

        if (! $added) {
            return back()->withErrors(['buy_again' => 'None of these items are available right now.']);
        }

        return redirect('/cart')->with('notice', $skipped ? 'Not fully added: ' . implode(', ', $skipped) . '.' : null);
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

        // latest problem report per seller part
        $reports = \App\Models\Dispute::where('buyer_id', $request->user()->id)->latest('id')->get()->unique('payout_id')->keyBy('payout_id');

        // every unfinished order (the tabs need them all), plus the newest finished ones; "Show older" raises ?older
        $older = min(1000, max(20, (int) $request->query('older', 20)));
        $mine = fn () => Order::with(['items.product', 'payouts'])->where('user_id', $request->user()->id);
        $open = $mine()->unfinished()->latest()->get();
        $done = $mine()->whereNotIn('id', $open->pluck('id'))->latest()->limit($older + 1)->get();
        $more = $done->count() > $older;

        $orders = $open->concat($done->take($older))->sortByDesc('id')->values()
            ->tap(fn ($all) => Order::preloadSellerNames($all))
            ->map(fn (Order $o) => [
                'id' => $o->id,
                'number' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT),
                'placed' => $o->created_at->format('M j, Y g:i A'),
                'total' => (float) $o->total,
                'total_kg' => (float) $o->total_kg,
                'fulfillment' => $o->fulfillment,
                'pickup_points' => $o->fulfillment === 'pickup' ? $o->pickupPoints() : [],
                'status' => $o->status,
                // delivered = every part was dropped off or confirmed received; parts refunded before arriving don't count,
                // but a part that arrived and was refunded afterwards still does
                'delivered' => $o->status !== 'cancelled'
                    && ($live = $o->payouts->filter(fn ($p) => $p->status !== 'refunded' || $p->delivered_at || $p->received_at))->isNotEmpty()
                    && $live->every(fn ($p) => $p->delivered_at || $p->received_at),
                'refund' => $o->status === 'cancelled' || ! $o->payouts->contains('status', 'refunded') ? null
                    : ($o->payouts->every(fn ($p) => $p->status === 'refunded') ? 'Refunded' : 'Partly refunded'),
                'payment_method' => $o->payment_method,
                'payment_status' => $o->payment_status,
                // something can still be cancelled, requested or reported on the order page
                'can_help' => $o->status !== 'cancelled' && ($o->canCancel()
                    || $o->payouts->contains(fn ($p) => $p->canRequestCancel($o) || $p->canReport($reports->get($p->id)))),
                // a seller shipped (or marked it ready) and the buyer has not confirmed receipt yet
                'to_confirm' => $o->payouts->contains(fn ($p) => $p->fulfillment_status === 'shipped' && ! $p->received_at && $p->status !== 'refunded'),
                // bought before its harvest date: the latest such date, else null
                'harvest' => $o->items->map(fn ($i) => $i->product?->harvest_date)
                    ->filter(fn ($d) => $d && $d->toDateString() > $o->created_at->toDateString())
                    ->max()?->format('M j, Y'),
                'items' => $o->items->map(fn ($i) => [
                    'id' => $i->id,
                    'seller_id' => $i->seller_id,
                    'subtotal' => (float) $i->subtotal,
                    'photo' => $i->product?->photoUrl(),
                    'refunded' => $o->payouts->firstWhere('seller_id', $i->seller_id)?->status === 'refunded',
                    'seller' => $o->sellerNames()[$i->seller_id] ?? 'Seller',
                    'name' => $i->name,
                    'unit' => $i->unit,
                    'quantity' => $i->quantity,
                    'product_id' => $i->product_id,
                    'reviewed' => in_array($o->id . '-' . $i->product_id, $reviewed),
                    'can_review' => (bool) $o->payouts->firstWhere('seller_id', $i->seller_id)?->received_at, // only after the buyer confirmed receipt
                ]),
            ]);

        return Inertia::render('orders', [
            'orders' => $orders,
            'older' => $more ? $older : null, // null: nothing older to show
            'summary' => $this->summary($request->user()->id),
        ]);
    }

    /* Side panel numbers: cancelled orders and refunded parts do not count */
    private function summary(int $me): array
    {
        $row = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->leftJoin('payouts', fn ($j) => $j->on('payouts.order_id', '=', 'order_items.order_id')->whereColumn('payouts.seller_id', 'order_items.seller_id'))
            ->where('orders.user_id', $me)
            ->where('orders.status', '!=', 'cancelled')
            ->where(fn ($q) => $q->whereNull('payouts.status')->orWhere('payouts.status', '!=', 'refunded'))
            ->selectRaw('COALESCE(SUM(order_items.subtotal), 0) AS total, COUNT(DISTINCT order_items.order_id) AS orders, COUNT(DISTINCT order_items.seller_id) AS farmers')
            ->first();

        return ['total' => (float) $row->total, 'orders' => (int) $row->orders, 'farmers' => (int) $row->farmers];
    }
}

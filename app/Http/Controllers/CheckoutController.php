<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Order;
use App\Models\Product;
use App\Support\Billing;
use App\Support\Delivery;
use App\Support\Platform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function show(Request $request)
    {
        $summary = CartItem::summaryFor($request->user()->id);

        if ($summary['items']->isEmpty()) {
            return redirect('/cart');
        }

        // meet-up points the sellers in this cart set for pickup (farm name falls back to the seller's name)
        $sellerIds = Product::whereIn('id', $summary['items']->pluck('product_id'))->pluck('user_id');
        $farms = \App\Models\User::whereIn('id', $sellerIds)->get()->map(fn ($u) => [
            'seller' => \App\Models\SellerApplication::where('user_id', $u->id)->value('farm_name') ?? $u->name,
            'address' => $u->pickup_address,
            'note' => $u->pickup_note,
        ])->values();

        return Inertia::render('checkout', $summary + ['farms' => $farms, 'onlinePayments' => Platform::onlinePayments(), 'feeRates' => Delivery::feeRates()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'fulfillment' => ['required', 'in:delivery,pickup'],
            'address' => ['required_if:fulfillment,delivery', 'nullable', 'string', 'max:500'],
            'phone' => ['required', 'digits:11'],
            'payment_method' => ['required', Platform::onlinePayments() ? 'in:online,cod' : 'in:cod'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'channel' => ['nullable', 'in:gcash,maya,card,bank'], // chosen at checkout for online payment (mock)
            'save_default' => ['nullable', 'boolean'], // keep these details for next time
            'pin_address' => ['nullable', 'string', 'max:500'], // the pinned address without the landmark
            'landmark' => ['nullable', 'string', 'max:150'],
        ]);

        $userId = $request->user()->id;
        $summary = CartItem::summaryFor($userId);

        if ($summary['items']->isEmpty()) {
            return redirect('/cart');
        }

        // NEW: backup check, block the order if the cart has the buyer's own product
        $hasOwnProduct = Product::whereIn('id', $summary['items']->pluck('product_id'))
            ->where('user_id', $userId)
            ->exists();

        if ($hasOwnProduct) {
            throw ValidationException::withMessages([
                'delivery' => 'Your cart has your own product. Please remove it before placing the order.',
            ]);
        }

        // a listing hidden by its seller or removed by the admin after it went into the cart cannot be bought
        $gone = Product::whereIn('id', $summary['items']->pluck('product_id'))->where('status', '!=', 'active')->pluck('name');
        if ($gone->isNotEmpty()) {
            throw ValidationException::withMessages(['delivery' => 'No longer for sale: ' . $gone->join(', ') . '. Remove it from your cart.']);
        }

        // block expired items (past their best_before date)
        $expired = Product::whereIn('id', $summary['items']->pluck('product_id'))
            ->whereNotNull('best_before')
            ->where('best_before', '<', now()->toDateString())
            ->pluck('name');
        if ($expired->isNotEmpty()) {
            throw ValidationException::withMessages(['delivery' => 'Expired: ' . $expired->join(', ') . '. Remove it from your cart.']);
        }

        // ready items first, then pre-order items: each group becomes its own order
        $groups = $summary['items']->groupBy(fn ($r) => $r['preorder'] ? 'pre' : 'ready')->sortKeysDesc();

        // delivery needs enough kilos for the distance from each seller, in every order; pickup has no rules
        if ($data['fulfillment'] === 'delivery') {
            foreach ($groups as $key => $items) {
                $sellers = \App\Models\User::whereIn('id', $items->pluck('seller_id')->unique())->get();
                $why = Delivery::blocker($items->groupBy('seller_id')->map(fn ($g) => $g->sum('kg'))->all(), isset($data['lat']) ? (float) $data['lat'] : null, isset($data['lng']) ? (float) $data['lng'] : null, $sellers);
                if ($why) {
                    throw ValidationException::withMessages(['delivery' => ($groups->count() > 1 ? ($key === 'pre' ? 'Pre-order items: ' : 'Ready items: ') : '') . $why]);
                }
            }
        }

        $online = $data['payment_method'] === 'online';

        // delivery fee per seller: base + per km from their farm pin to the buyer's pin (pins checked by Delivery::blocker above)
        $fees = [];
        if ($data['fulfillment'] === 'delivery') {
            $rates = Delivery::feeRates();
            foreach (\App\Models\User::whereIn('id', $summary['items']->pluck('seller_id')->unique())->get(['id', 'pickup_lat', 'pickup_lng']) as $s) {
                $fees[$s->id] = Delivery::fee(Delivery::km((float) $data['lat'], (float) $data['lng'], (float) $s->pickup_lat, (float) $s->pickup_lng), $rates);
            }
        }

        // one transaction for all of them: if anything runs out of stock, no order is placed
        $orders = DB::transaction(function () use ($groups, $data, $userId, $online, $fees) {
            // lock every product up front in id order, so two carts holding the same items in a different order cannot deadlock
            Product::whereIn('id', $groups->collapse()->pluck('product_id'))->orderBy('id')->lockForUpdate()->get();
            $unbilled = $fees; // a seller in both the ready and the pre-order part is charged once, on the first

            $orders = $groups->map(function ($items) use ($data, $userId, $online, &$unbilled) {
                $order = Order::create([
                    'user_id' => $userId,
                    'total_kg' => round($items->sum('kg'), 2),
                    'total' => round($items->sum('subtotal'), 2),
                    'fulfillment' => $data['fulfillment'],
                    'address' => $data['fulfillment'] === 'pickup'
                        ? 'Pickup at the seller\'s meet-up point (see pickup location)'
                        : $data['address'],
                    'phone' => $data['phone'],
                    'lat' => $data['fulfillment'] === 'delivery' ? ($data['lat'] ?? null) : null,
                    'lng' => $data['fulfillment'] === 'delivery' ? ($data['lng'] ?? null) : null,
                    'status' => 'pending',
                    'payment_method' => $data['payment_method'],
                    // online = buyer pays FarmLinked first, cod = buyer pays the farmer directly
                    'payment_status' => $online ? 'awaiting_payment' : 'unpaid',
                ]);

                $bySeller = [];

                foreach ($items as $row) {
                    $product = Product::lockForUpdate()->find($row['product_id']);

                    if ($row['base_qty'] > $product->stock) {
                        throw ValidationException::withMessages([
                            'delivery' => "Not enough stock for {$product->name}.",
                        ]);
                    }

                    $product->decrement('stock', $row['base_qty']);

                    $bySeller[$product->user_id] = ($bySeller[$product->user_id] ?? 0) + $row['subtotal'];

                    $order->items()->create([
                        'product_id' => $product->id,
                        'seller_id' => $product->user_id,
                        'name' => $row['name'],
                        'unit' => $row['unit'],
                        'quantity' => $row['quantity'],
                        'base_qty' => $row['base_qty'],
                        'kg' => $row['kg'],
                        'unit_price' => $row['unit_price'],
                        'subtotal' => $row['subtotal'],
                    ]);
                }

                // one payout row per farmer: how much they get, and how much FarmLinked keeps.
                // gross includes the delivery fee (so a refund returns it too); commission is on the produce only
                $orderFee = 0;
                foreach ($bySeller as $sellerId => $goods) {
                    $goods = round($goods, 2); // a float sum of subtotals; stored and shown as pesos and centavos
                    $fee = $unbilled[$sellerId] ?? 0;
                    unset($unbilled[$sellerId]);
                    $orderFee += $fee;
                    $commission = round($goods * Platform::COMMISSION_RATE, 2);

                    $order->payouts()->create([
                        'seller_id' => $sellerId,
                        'gross' => $goods + $fee,
                        'delivery_fee' => $fee,
                        'commission' => $commission,
                        'net' => round($goods + $fee - $commission, 2),
                        'mode' => $online ? 'release' : 'collect',
                        'status' => $online ? 'awaiting_payment' : 'commission_due',
                    ]);
                }
                if ($orderFee > 0) {
                    $order->update(['delivery_fee' => $orderFee, 'total' => round($order->total + $orderFee, 2)]);
                }

                return $order;
            })->values();

            CartItem::where('user_id', $userId)->delete();

            return $orders;
        }, 3); // retried if a cancel restocking the same products deadlocks with it

        // only after the order went through
        if (! empty($data['save_default'])) {
            $details = ['phone' => $data['phone']];
            if ($data['fulfillment'] === 'delivery' && isset($data['lat'], $data['lng'])) {
                $details += [
                    'address' => $data['pin_address'] ?? null,
                    'landmark' => $data['landmark'] ?? null,
                    'address_lat' => $data['lat'],
                    'address_lng' => $data['lng'],
                ];
            }
            $request->user()->update($details);
        }

        foreach ($orders as $order) {
            Billing::log($order, 'order_placed', null, (float) $order->total, $order->payment_method . ' / ' . $order->fulfillment, $userId);
            if (! $online) {
                Billing::statements($order->load('payouts')); // cash: seller keeps the sale and owes the commission
                self::tellSellers($order); // online orders tell the seller once they are paid (markPaid)
            }
        }

        // online: on to the sandbox gateway, which pays every order from this checkout in one go
        if ($online) {
            return redirect()->route('pay.sandbox', ['orders' => $orders->pluck('id')->join(','), 'channel' => $data['channel'] ?? 'gcash'])->with('just_placed', true);
        }

        // one order: its receipt. Two orders: the list, where both are
        return redirect($orders->count() > 1 ? '/orders' : "/orders/{$orders->first()->id}/confirmation")->with('just_placed', true);
    }

    public function confirmation(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        // what each seller has done so far, and which products the buyer already reviewed
        $payouts = $order->payouts()->with('courier:id,name,phone')->get()->keyBy('seller_id');
        $disputes = \App\Models\Dispute::where('order_id', $order->id)->latest('id')->get()->groupBy('seller_id')->map(fn ($g) => $g->first());
        $reviewed = DB::table('reviews')->where('reviewer_id', $request->user()->id)->where('order_id', $order->id)->pluck('product_id')->all();
        $courierStars = DB::table('courier_ratings')->whereIn('payout_id', $payouts->pluck('id'))->pluck('rating', 'payout_id');

        return Inertia::render('order-confirmation', [
            // true only right after checkout; the 15 s refresh asks for 'order' alone, so the heading stays
            'justPlaced' => (bool) session('just_placed'),
            'order' => [
                'id' => $order->id,
                'number' => 'FL-' . str_pad($order->id, 5, '0', STR_PAD_LEFT),
                'buyer' => $request->user()->name,
                'can_cancel' => $order->canCancel(),
                'reasons' => \App\Models\Dispute::REASONS,
                'total' => (float) $order->total,
                'delivery_fee' => (float) $order->delivery_fee,
                'total_kg' => (float) $order->total_kg,
                'fulfillment' => $order->fulfillment,
                'address' => $order->address,
                'phone' => $order->phone,
                'pickup_points' => $order->fulfillment === 'pickup' ? $order->pickupPoints() : [],
                'status' => $order->status,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'payment_reference' => $order->payment_reference,
                'placed' => $order->created_at->format('M j, Y g:i A'),
                'items' => $order->items->map(fn ($i) => [
                    'id' => $i->id,
                    'seller_id' => $i->seller_id,
                    'seller' => $order->sellerNames()[$i->seller_id] ?? 'Seller',
                    'seller_status' => $payouts[$i->seller_id]->fulfillment_status ?? 'pending',
                    'seller_received' => (bool) ($payouts[$i->seller_id]->received_at ?? false),
                    'courier' => ($c = $payouts[$i->seller_id]->courier ?? null) ? ['name' => $c->name, 'phone' => $c->phone, 'delivered' => (bool) $payouts[$i->seller_id]->delivered_at, 'note' => $payouts[$i->seller_id]->delivery_note,
                        'payout_id' => $payouts[$i->seller_id]->id, 'rating' => $courierStars[$payouts[$i->seller_id]->id] ?? null] : null,
                    'seller_refunded' => ($payouts[$i->seller_id]->status ?? null) === 'refunded',
                    ...(($payouts[$i->seller_id] ?? null)?->cancelState($order) ?? ['can_request_cancel' => false, 'cancel_state' => null]),
                    'can_report' => (bool) ($payouts[$i->seller_id] ?? null)?->canReport($disputes[$i->seller_id] ?? null),
                    'delivery_photo' => ($payouts[$i->seller_id] ?? null)?->deliveryPhotoUrl(),
                    'dispute' => ($d = $disputes[$i->seller_id] ?? null) ? [
                        'id' => $d->id, 'photo' => $d->photoUrl(), 'status' => $d->status, 'reason' => \App\Models\Dispute::REASONS[$d->reason] ?? $d->reason, 'details' => $d->details,
                        'seller_response' => $d->seller_response, 'resolution_note' => $d->resolution_note, 'resolved_by' => $d->resolved_by,
                    ] : null,
                    'product_id' => $i->product_id,
                    'unit_price' => (float) $i->unit_price,
                    'reviewed' => in_array($i->product_id, $reviewed),
                    'name' => $i->name,
                    'unit' => $i->unit,
                    'quantity' => $i->quantity,
                    'kg' => (float) $i->kg,
                    'subtotal' => (float) $i->subtotal,
                ]),
            ],
        ]);
    }

    /* "Pay now" on a receipt: send the buyer to the sandbox gateway, like a real hosted checkout */
    public function pay(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);
        abort_unless(Platform::onlinePayments(), 403, 'Online payment is not available yet.');
        abort_unless(
            $order->payment_method === 'online' && $order->payment_status === 'awaiting_payment',
            403
        );

        $data = $request->validate([
            'channel' => ['required', 'in:gcash,maya,card,bank'],
        ]);

        return redirect()->route('pay.sandbox', ['orders' => (string) $order->id, 'channel' => $data['channel']]);
    }

    /**
     * FarmLinked Pay (SANDBOX): a stand-in for a real gateway such as PayMongo. No real money and no card or
     * wallet details: the buyer only picks what happens (pay, fail, cancel). Only runs on localhost (Platform::onlinePayments).
     */
    public function sandbox(Request $request)
    {
        $data = $request->validate([
            'orders' => ['required', 'string', 'max:100', 'regex:/^\d+(,\d+)*$/'],
            'channel' => ['required', 'in:gcash,maya,card,bank'],
        ]);
        $orders = $this->payable($request, explode(',', $data['orders']));

        return Inertia::render('payment/sandbox', [
            'orders' => $orders->map(fn (Order $o) => ['id' => $o->id, 'number' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT), 'total' => (float) $o->total])->values(),
            'total' => (float) $orders->sum('total'),
            'channel' => $data['channel'],
            'merchant' => config('app.name'),
            'justPlaced' => (bool) session('just_placed'), // came straight from checkout
        ]);
    }

    public function sandboxFinish(Request $request)
    {
        $data = $request->validate([
            'orders' => ['required', 'array', 'max:10'],
            'orders.*' => ['integer'],
            'channel' => ['required', 'in:gcash,maya,card,bank'],
            'result' => ['required', 'in:paid,failed,cancelled'],
            'placed' => ['nullable', 'boolean'],
            'reference' => ['nullable', 'regex:/^\d{13}$/'], // demo GCash/bank reference typed by the buyer
        ]);
        $orders = $this->payable($request, $data['orders']);
        $me = $request->user()->id;

        $cancelled = false;
        foreach ($orders as $order) {
            if ($data['result'] !== 'paid') {
                Billing::log($order, "payment_{$data['result']}", null, (float) $order->total, strtoupper($data['channel']) . ' (sandbox)', $me);
            } elseif (! $this->markPaid($order, $data['channel'], $me, $data['reference'] ?? null) && $order->fresh()->status === 'cancelled') {
                $cancelled = true; // expired or cancelled while the buyer was on the payment page
            }
        }

        $back = redirect($orders->count() > 1 ? '/orders' : "/orders/{$orders->first()->id}/confirmation")->with('just_placed', (bool) ($data['placed'] ?? false));

        if ($cancelled) {
            return $back->withErrors(['payment' => 'This order was cancelled before the payment went through. Nothing was charged.']);
        }

        return $data['result'] === 'paid'
            ? $back
            : $back->withErrors(['payment' => $data['result'] === 'failed' ? 'Payment failed (sandbox). Nothing was charged. You can try again.' : 'Payment cancelled. Nothing was charged.']);
    }

    /** The buyer's own online orders that still wait for payment; 404 when none (paid already, cancelled, someone else's). */
    private function payable(Request $request, array $ids)
    {
        abort_unless(Platform::onlinePayments(), 403, 'Online payment is not available yet.');

        $orders = Order::whereIn('id', $ids)->where('user_id', $request->user()->id)
            ->where('payment_method', 'online')->where('payment_status', 'awaiting_payment')->orderBy('id')->get();
        abort_if($orders->isEmpty(), 404);

        return $orders;
    }

    /* Sandbox payment succeeded: mark the order paid. False when it is no longer waiting for payment (paid twice, cancelled, expired). */
    private function markPaid(Order $order, string $channel, int $userId, ?string $reference = null): bool
    {
        return DB::transaction(function () use ($order, $channel, $userId, $reference) {
            // same lock order as Refunds::cancelOrder (payouts, then the order)
            $payouts = $order->payouts()->orderBy('id')->lockForUpdate()->get();
            $order = Order::lockForUpdate()->findOrFail($order->id);
            if ($order->payment_status !== 'awaiting_payment' || $order->status === 'cancelled') {
                return false;
            }

            $order->update([
                'payment_status' => 'paid',
                'payment_reference' => 'DEMO-' . strtoupper($channel) . '-' . ($reference ?? strtoupper(Str::random(8))),
                'status' => 'processing',
                'paid_at' => now(),
            ]);

            // FarmLinked holds the money until the buyer confirms receipt
            Billing::paymentSecured($order->setRelation('payouts', $payouts), $userId);
            self::tellSellers($order);

            return true;
        });
    }

    /** Email each seller in the order that there is something to accept. */
    private static function tellSellers(Order $order): void
    {
        foreach ($order->payouts as $p) {
            $num = \App\Support\Notify::number($order->id);
            \App\Support\Notify::send($p->seller_id, "New order {$num}", "You have a new order {$num} (PHP " . number_format((float) $p->gross, 2) . '). Accept or reject it in Incoming Orders.', '/farmer/orders');
        }
    }
}
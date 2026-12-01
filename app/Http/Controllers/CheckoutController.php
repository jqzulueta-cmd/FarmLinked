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

        return Inertia::render('checkout', $summary + ['farms' => $farms, 'onlinePayments' => Platform::onlinePayments()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'fulfillment' => ['required', 'in:delivery,pickup'],
            'address' => ['required_if:fulfillment,delivery', 'nullable', 'string', 'max:500'],
            'phone' => ['required', 'string', 'max:30'],
            'payment_method' => ['required', Platform::onlinePayments() ? 'in:online,cod' : 'in:cod'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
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

        // delivery needs the admin's minimum kg and every farm within the max distance; pickup has no rules
        if ($data['fulfillment'] === 'delivery') {
            $sellers = \App\Models\User::whereIn('id', Product::whereIn('id', $summary['items']->pluck('product_id'))->pluck('user_id'))->get();
            $why = Delivery::blocker($summary['totalKg'], isset($data['lat']) ? (float) $data['lat'] : null, isset($data['lng']) ? (float) $data['lng'] : null, $sellers);
            if ($why) {
                throw ValidationException::withMessages(['delivery' => $why]);
            }
        }

        $online = $data['payment_method'] === 'online';

        $order = DB::transaction(function () use ($summary, $data, $userId, $online) {
            $order = Order::create([
                'user_id' => $userId,
                'total_kg' => $summary['totalKg'],
                'total' => $summary['subtotal'],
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

            foreach ($summary['items'] as $row) {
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

            // one payout row per farmer: how much they get, and how much FarmLinked keeps
            foreach ($bySeller as $sellerId => $gross) {
                $commission = round($gross * Platform::COMMISSION_RATE, 2);

                $order->payouts()->create([
                    'seller_id' => $sellerId,
                    'gross' => $gross,
                    'commission' => $commission,
                    'net' => round($gross - $commission, 2),
                    'mode' => $online ? 'release' : 'collect',
                    'status' => $online ? 'awaiting_payment' : 'commission_due',
                ]);
            }

            CartItem::where('user_id', $userId)->delete();

            return $order;
        });

        Billing::log($order, 'order_placed', null, (float) $order->total, $order->payment_method . ' / ' . $order->fulfillment, $userId);
        if (! $online) {
            Billing::statements($order->load('payouts')); // cash: seller keeps the sale and owes the commission
        }

        return redirect("/orders/{$order->id}/confirmation");
    }

    public function confirmation(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        // what each seller has done so far, and which products the buyer already reviewed
        $payouts = $order->payouts()->with('courier:id,name,phone')->get()->keyBy('seller_id');
        $disputes = \App\Models\Dispute::where('order_id', $order->id)->latest('id')->get()->groupBy('seller_id')->map(fn ($g) => $g->first());
        $reviewed = DB::table('reviews')->where('reviewer_id', $request->user()->id)->where('order_id', $order->id)->pluck('product_id')->all();

        return Inertia::render('order-confirmation', [
            'order' => [
                'id' => $order->id,
                'number' => 'FL-' . str_pad($order->id, 5, '0', STR_PAD_LEFT),
                'buyer' => $request->user()->name,
                'can_cancel' => in_array($order->status, ['pending', 'processing']) && $order->payouts()->where('fulfillment_status', '!=', 'pending')->doesntExist(),
                'reasons' => \App\Models\Dispute::REASONS,
                'total' => (float) $order->total,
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
                    'courier' => ($c = $payouts[$i->seller_id]->courier ?? null) ? ['name' => $c->name, 'phone' => $c->phone, 'delivered' => (bool) $payouts[$i->seller_id]->delivered_at, 'note' => $payouts[$i->seller_id]->delivery_note] : null,
                    'seller_refunded' => ($payouts[$i->seller_id]->status ?? null) === 'refunded',
                    'can_report' => $this->canReport($order, $payouts[$i->seller_id] ?? null, $disputes[$i->seller_id] ?? null),
                    'dispute' => ($d = $disputes[$i->seller_id] ?? null) ? [
                        'id' => $d->id, 'status' => $d->status, 'reason' => \App\Models\Dispute::REASONS[$d->reason] ?? $d->reason, 'details' => $d->details,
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

    // report a problem: seller accepted, not refunded yet, no open report, within 14 days of shipping
    private function canReport(Order $order, ?\App\Models\Payout $p, ?\App\Models\Dispute $d): bool
    {
        return $p && $p->fulfillment_status !== 'pending' && $p->status !== 'refunded'
            && ! ($d && $d->isActive()) && $p->reportWindowOpen();
    }

    /* MOCK payment: no real money. It confirms instantly like a real gateway would. */
    public function pay(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);
        abort_unless(Platform::onlinePayments(), 403, 'Online payment is not available yet.');
        abort_unless(
            $order->payment_method === 'online' && $order->payment_status === 'awaiting_payment',
            403
        );

        $data = $request->validate([
            'channel' => ['required', 'in:gcash,card,bank'],
        ]);

        DB::transaction(function () use ($order, $data, $request) {
            $order->update([
                'payment_status' => 'paid',
                'payment_reference' => strtoupper($data['channel']) . '-' . strtoupper(Str::random(8)),
                'status' => 'processing',
                'paid_at' => now(),
            ]);

            // FarmLinked holds the money until the buyer confirms receipt
            Billing::paymentSecured($order->load('payouts'), $request->user()->id);
        });

        return back();
    }
}
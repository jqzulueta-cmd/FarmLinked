<?php

namespace App\Http\Controllers;

use App\Models\Payout;
use App\Support\Billing;
use App\Support\Refunds;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class FarmerOrderController extends Controller
{
    /* each step can only move forward one at a time */
    private const FLOW = ['pending' => 'confirmed', 'confirmed' => 'shipped'];

    public function index(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'farmer', 403);

        $disputes = \App\Models\Dispute::where('seller_id', $user->id)->latest('id')->get()->groupBy('payout_id')->map(fn ($g) => $g->first());

        $orders = Payout::with(['order.user:id,name', 'order.items', 'courier:id,name,phone'])
            ->where('seller_id', $user->id)
            ->where('status', '!=', 'awaiting_payment') // online orders show up once the buyer has paid
            ->latest()
            ->get()
            ->map(function (Payout $p) use ($user, $disputes) {
                $o = $p->order;

                return [
                    'id' => $p->id,
                    'number' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT),
                    'placed' => $o->created_at->format('M j, Y g:i A'),
                    'buyer' => $o->user?->name,
                    'fulfillment' => $o->fulfillment,
                    'payment_method' => $o->payment_method,
                    'status' => $p->fulfillment_status,
                    'payout_status' => $p->status, // holding | released | commission_due | collected
                    'received' => (bool) $p->received_at,
                    'courier' => $p->courier ? ['name' => $p->courier->name, 'phone' => $p->courier->phone, 'note' => $p->delivery_note] : null,
                    'delivered' => (bool) $p->delivered_at,
                    'dispute' => ($d = $disputes[$p->id] ?? null) ? [
                        'id' => $d->id, 'status' => $d->status, 'reason' => \App\Models\Dispute::REASONS[$d->reason] ?? $d->reason, 'details' => $d->details,
                        'seller_response' => $d->seller_response, 'resolution_note' => $d->resolution_note, 'resolved_by' => $d->resolved_by,
                    ] : null,
                    // buyer's address and phone are shared only after the farmer accepts
                    'address' => $p->fulfillment_status === 'pending' ? null : $o->address,
                    'phone' => $p->fulfillment_status === 'pending' ? null : $o->phone,
                    // straight-line distance from the buyer's checkout pin to this farm; the pin itself only after accepting
                    'distance_km' => $o->lat !== null && $user->pickup_lat !== null ? round(\App\Support\Delivery::km((float) $o->lat, (float) $o->lng, (float) $user->pickup_lat, (float) $user->pickup_lng), 1) : null,
                    'pin' => $p->fulfillment_status === 'pending' || $o->lat === null ? null : ['lat' => (float) $o->lat, 'lng' => (float) $o->lng],
                    'gross' => (float) $p->gross,
                    'commission' => (float) $p->commission,
                    'net' => (float) $p->net,
                    'items' => $o->items->where('seller_id', $user->id)->values()->map(fn ($i) => [
                        'id' => $i->id,
                        'name' => $i->name,
                        'unit' => $i->unit,
                        'quantity' => $i->quantity,
                        'subtotal' => (float) $i->subtotal,
                    ]),
                ];
            });

        return Inertia::render('farmer/orders', [
            'orders' => $orders,
            'pickup' => ['address' => $user->pickup_address, 'note' => $user->pickup_note],
            'couriers' => \App\Models\User::where('role', 'courier')->whereNull('suspended_at')->orderBy('name')->get(['id', 'name', 'phone']),
        ]);
    }

    /* Seller rejects a new order: the buyer is refunded in full and the stock goes back */
    public function reject(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_unless($payout->fulfillment_status === 'pending' && in_array($payout->status, ['holding', 'released', 'commission_due']), 422, 'Only new orders can be rejected.');

        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);

        Refunds::rejectPayout($payout, $request->user()->id, 'Seller rejected the order: ' . $data['reason']);

        return back();
    }

    /* Swap the courier (or take the delivery back) while it is on the way, e.g. the courier was suspended */
    public function courier(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_unless($payout->fulfillment_status === 'shipped' && $payout->order->fulfillment === 'delivery'
            && ! $payout->delivered_at && ! $payout->received_at && $payout->status !== 'refunded', 422, 'This delivery can no longer be reassigned.');

        $courier = $request->validate(['courier_id' => $this->courierRule()])['courier_id'] ?? null;
        $payout->update(['courier_id' => $courier]);
        Billing::log($payout->order_id, 'courier_changed', $payout, null, $courier ? "Handed to courier #{$courier}" : 'Seller delivers it', $request->user()->id);

        return back();
    }

    // an active (not suspended) courier account; empty = the seller delivers it
    private function courierRule(): array
    {
        return ['nullable', 'integer', Rule::exists('users', 'id')->where('role', 'courier')->whereNull('suspended_at')];
    }

    public function update(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_if(in_array($payout->status, ['awaiting_payment', 'refunded']), 422);

        $next = self::FLOW[$payout->fulfillment_status] ?? null;
        abort_unless($next, 422);

        // shipping a delivery order: optionally hand it to a FarmLinked courier (empty = the seller delivers it)
        $courier = $next === 'shipped' && $payout->order->fulfillment === 'delivery'
            ? $request->validate(['courier_id' => $this->courierRule()])['courier_id'] ?? null
            : null;

        $payout->update([
            'fulfillment_status' => $next,
            $next . '_at' => now(),
            'courier_id' => $courier,
        ]);

        Billing::log($payout->order_id, $next === 'confirmed' ? 'seller_accepted' : 'seller_shipped', $payout, null, $courier ? "Handed to courier #{$courier}" : null, $request->user()->id);

        $payout->order->syncFulfillment(); // keep the buyer's order status in sync with all farmers in that order

        return back();
    }
}
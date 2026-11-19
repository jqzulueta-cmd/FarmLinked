<?php

namespace App\Http\Controllers;

use App\Models\Payout;
use App\Support\Billing;
use Illuminate\Http\Request;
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

        $orders = Payout::with(['order.user:id,name', 'order.items'])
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
                    'dispute' => ($d = $disputes[$p->id] ?? null) ? [
                        'id' => $d->id, 'status' => $d->status, 'reason' => \App\Models\Dispute::REASONS[$d->reason] ?? $d->reason, 'details' => $d->details,
                        'seller_response' => $d->seller_response, 'resolution_note' => $d->resolution_note, 'resolved_by' => $d->resolved_by,
                    ] : null,
                    // buyer's address and phone are shared only after the farmer accepts
                    'address' => $p->fulfillment_status === 'pending' ? null : $o->address,
                    'phone' => $p->fulfillment_status === 'pending' ? null : $o->phone,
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
        ]);
    }

    public function update(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_if(in_array($payout->status, ['awaiting_payment', 'refunded']), 422);

        $next = self::FLOW[$payout->fulfillment_status] ?? null;
        abort_unless($next, 422);

        $payout->update([
            'fulfillment_status' => $next,
            $next . '_at' => now(),
        ]);

        Billing::log($payout->order_id, $next === 'confirmed' ? 'seller_accepted' : 'seller_shipped', $payout, null, null, $request->user()->id);

        // keep the buyer's order status in sync with all farmers in that order
        $order = $payout->order;
        $all = $order->payouts()->pluck('fulfillment_status');

        if ($all->every(fn ($s) => $s === 'shipped')) {
            $order->update(['status' => 'shipped']);
        } elseif ($all->every(fn ($s) => in_array($s, ['confirmed', 'shipped']))) {
            $order->update(['status' => 'confirmed']);
        }

        return back();
    }
}
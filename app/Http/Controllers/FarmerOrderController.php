<?php

namespace App\Http\Controllers;

use App\Models\Payout;
use App\Models\User;
use App\Support\Billing;
use App\Support\Refunds;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

        // every unfinished order (tabs and to-do counts need them all), plus the newest finished ones; "Show older" raises ?older
        $older = min(1000, max(20, (int) $request->query('older', 20)));
        $mine = fn () => Payout::with(['order.user:id,name', 'order.items.product', 'courier:id,name,phone'])
            ->where('seller_id', $user->id)
            ->where('status', '!=', 'awaiting_payment'); // online orders show up once the buyer has paid
        $open = $mine()->where(fn ($q) => $q->where(fn ($w) => $w->where('status', '!=', 'refunded')->whereNull('received_at'))
            ->orWhereIn('id', \App\Models\Dispute::whereIn('status', ['open', 'escalated'])->select('payout_id')))->latest()->get();
        $done = $mine()->whereNotIn('id', $open->pluck('id'))->latest()->limit($older + 1)->get();
        $more = $done->count() > $older;

        $orders = $open->concat($done->take($older))->sortByDesc('id')->values()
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
                    'cancel_request' => $p->cancelPending() ? $p->cancel_reason : null,
                    'harvest_wait' => $p->waitingForHarvest(),
                    'courier' => $p->courier ? ['id' => $p->courier->id, 'name' => $p->courier->name, 'phone' => $p->courier->phone, 'note' => $p->delivery_note] : null,
                    'delivered' => (bool) $p->delivered_at,
                    'delivery_photo' => $p->deliveryPhotoUrl(),
                    'dispute' => ($d = $disputes[$p->id] ?? null) ? [
                        'id' => $d->id, 'photo' => $d->photoUrl(), 'status' => $d->status, 'reason' => \App\Models\Dispute::REASONS[$d->reason] ?? $d->reason, 'details' => $d->details,
                        'seller_response' => $d->seller_response, 'resolution_note' => $d->resolution_note, 'resolved_by' => $d->resolved_by,
                        'reply_by' => $d->created_at->copy()->addHours(\App\Models\Dispute::SELLER_REPLY_HOURS)->toIso8601String(),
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
                        'photo' => $i->product?->photoUrl(),
                    ]),
                ];
            });

        return Inertia::render('farmer/orders', [
            'orders' => $orders,
            'older' => $more ? $older : null, // null: nothing older to show
            'pickup' => ['address' => $user->pickup_address, 'note' => $user->pickup_note],
            'couriers' => \App\Models\User::where('role', 'courier')->whereNull('suspended_at')->whereNull('deactivated_at')
                ->where(fn ($q) => $q->whereNull('courier_seller_id')->orWhere('courier_seller_id', $user->id))->orderBy('name')->get(['id', 'name', 'phone']),
        ]);
    }

    /* Seller rejects a new order: the buyer is refunded in full and the stock goes back */
    public function reject(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_unless($payout->fulfillment_status === 'pending' && in_array($payout->status, ['holding', 'released', 'commission_due']), 422, 'Only new orders can be rejected.');

        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);

        Refunds::rejectPayout($payout, $request->user()->id, 'Seller rejected the order: ' . $data['reason']);
        $this->tellBuyer($payout, 'could not take', "The seller could not take your order {num}: {$data['reason']}. That part was cancelled and anything you paid for it is refunded.");

        return back();
    }

    /* Swap the courier (or take the delivery back) while it is on the way, e.g. the courier was suspended */
    public function courier(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_unless($payout->fulfillment_status === 'shipped' && $payout->order->fulfillment === 'delivery'
            && ! $payout->delivered_at && ! $payout->received_at && $payout->status !== 'refunded', 422, 'This delivery can no longer be reassigned.');

        $courier = $request->validate(['courier_id' => $this->courierRule($payout->seller_id)])['courier_id'] ?? null;
        $payout->update(['courier_id' => $courier]);
        Billing::log($payout->order_id, 'courier_changed', $payout, null, $courier ? "Handed to courier #{$courier}" : 'Seller delivers it', $request->user()->id);

        return back();
    }

    /* Seller answers the buyer's cancellation request */
    public function answerCancel(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        $action = $request->validate(['action' => ['required', 'in:approve,decline']])['action'];
        abort_unless($payout->cancelPending(), 422, 'There is no cancellation request to answer.');

        if ($action === 'approve') {
            // refunds what was paid, puts the stock back and updates the order
            \App\Support\Refunds::rejectPayout($payout, $request->user()->id, 'Seller approved the buyer\'s cancellation', 'cancel_approved');
            $this->tellBuyer($payout, 'cancellation approved', 'The seller approved your cancellation of order {num}. Anything you paid for it is refunded.');
        } else {
            $payout->update(['cancel_declined_at' => now()]);
            $payout->order->touch(); // so the buyer's bell shows the answer
            Billing::log($payout->order_id, 'cancel_declined', $payout, null, null, $request->user()->id);
            $this->tellBuyer($payout, 'cancellation declined', 'The seller declined your cancellation request for order {num}, so it goes ahead. You can report a problem after it ships.');
        }

        return back();
    }

    /** Email the buyer about this seller's part of the order. {num} becomes the order number. */
    private function tellBuyer(Payout $payout, string $what, string $text): void
    {
        $num = \App\Support\Notify::number($payout->order_id);
        \App\Support\Notify::send($payout->order->user_id, "Order {$num}: {$what}", str_replace('{num}', $num, $text), "/orders/{$payout->order_id}/confirmation");
    }

    // an active courier of this seller (or a shared one); empty = the seller delivers it
    private function courierRule(int $sellerId): array
    {
        return ['nullable', 'integer', Rule::exists('users', 'id')->where('role', 'courier')->whereNull('suspended_at')->whereNull('deactivated_at')
            ->where(fn ($q) => $q->where(fn ($w) => $w->whereNull('courier_seller_id')->orWhere('courier_seller_id', $sellerId)))];
    }

    public function update(Request $request, Payout $payout)
    {
        abort_unless($request->user()->role === 'farmer' && $payout->seller_id === $request->user()->id, 403);
        abort_if(in_array($payout->status, ['awaiting_payment', 'refunded']), 422);

        $next = self::FLOW[$payout->fulfillment_status] ?? null;
        abort_unless($next, 422);

        // pre-orders may ship before their harvest date (crops can come in early); the buyer is told
        $early = $next === 'shipped' ? $payout->waitingForHarvest() : null;
        abort_if($next === 'shipped' && $payout->cancelPending(), 422, 'Approve or decline the cancellation request first.');

        // shipping a delivery order: optionally hand it to a FarmLinked courier (empty = the seller delivers it)
        $courier = $next === 'shipped' && $payout->order->fulfillment === 'delivery'
            ? $request->validate(['courier_id' => $this->courierRule($payout->seller_id)])['courier_id'] ?? null
            : null;

        DB::transaction(function () use ($payout, $next, $courier, $request) {
            // a buyer cancel or a double click at the same moment: only the first change counts
            $locked = Payout::lockForUpdate()->findOrFail($payout->id);
            abort_if($locked->status === 'refunded' || $locked->fulfillment_status !== $payout->fulfillment_status, 409, 'This order just changed. Refresh the page.');

            $locked->update([
                'fulfillment_status' => $next,
                $next . '_at' => now(),
                'courier_id' => $courier,
            ]);

            Billing::log($locked->order_id, $next === 'confirmed' ? 'seller_accepted' : 'seller_shipped', $locked, null, $courier ? "Handed to courier #{$courier}" : null, $request->user()->id);

            $locked->order->syncFulfillment(); // keep the buyer's order status in sync with all farmers in that order
        });

        $pickup = $payout->order->fulfillment === 'pickup';
        $note = $early ? " Good news: your pre-order was harvested early, ahead of the planned {$early}." : '';
        $next === 'confirmed'
            ? $this->tellBuyer($payout, 'accepted', 'The seller accepted your order {num} and is preparing it.')
            : $this->tellBuyer($payout, ($pickup ? 'ready for pickup' : 'on the way') . ($early ? ' early' : ''), ($pickup
                ? 'Your order {num} is ready for pickup at the seller\'s meet-up point. Confirm in FarmLinked once you have it.'
                : 'Your order {num} is on the way. Confirm in FarmLinked once you receive it.') . $note);

        // the seller's own (private) courier hears about an early pre-order so it is not mistaken for a later delivery
        if ($early && $courier && User::whereKey($courier)->value('courier_seller_id') === $payout->seller_id) {
            $num = \App\Support\Notify::number($payout->order_id);
            \App\Support\Notify::send((int) $courier, "Delivery {$num}: pre-order ready early",
                "Pre-order {$num} was harvested early (planned for {$early}) and is ready now. Pick it up at the farm.", '/courier');
        }

        return back();
    }
}
<?php

namespace App\Http\Controllers;

use App\Models\Dispute;
use App\Models\Order;
use App\Models\Payout;
use App\Support\Billing;
use App\Support\Notify;
use App\Support\Refunds;
use App\Support\Uploads;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DisputeController extends Controller
{

    /* Buyer's page: orders they can still cancel or report, plus past reports and cancelled orders */
    public function mine(Request $request)
    {
        $me = $request->user()->id;

        // Orders with something the buyer can still do: cancel all of it, or report one seller's part
        $open = Order::with(['items', 'payouts.courier'])->where('user_id', $me)->where('status', '!=', 'cancelled')->latest()->get()->tap(fn ($all) => Order::preloadSellerNames($all));
        $reports = Dispute::whereIn('order_id', $open->pluck('id'))->latest('id')->get()->groupBy('order_id'); // one query, not one per order
        $open = $open->map(function ($o) use ($reports) {
            $latest = ($reports[$o->id] ?? collect())->unique('seller_id')->keyBy('seller_id');
            $names = $o->sellerNames();

            return [
                'id' => $o->id, 'order' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT), 'total' => (float) $o->total,
                'paid' => $o->payment_status === 'paid', 'can_cancel' => $o->canCancel(),
                'fulfillment' => $o->fulfillment, 'address' => $o->address, 'phone' => $o->phone,
                'pickup_points' => $o->fulfillment === 'pickup' ? $o->pickupPoints() : [],
                'sellers' => $o->items->groupBy('seller_id')->map(fn ($items, $sellerId) => [
                    'id' => (int) $sellerId, 'name' => $names[$sellerId] ?? 'Seller',
                    'can_report' => (bool) ($p = $o->payouts->firstWhere('seller_id', $sellerId))?->canReport($latest[$sellerId] ?? null),
                    ...($p?->cancelState($o) ?? ['can_request_cancel' => false, 'cancel_state' => null]),
                    'status' => $p?->fulfillment_status ?? 'pending', 'received' => (bool) $p?->received_at, 'refunded' => $p?->status === 'refunded',
                    'delivery_photo' => $p?->deliveryPhotoUrl(),
                    'courier' => $p?->courier ? ['name' => $p->courier->name, 'phone' => $p->courier->phone, 'delivered' => (bool) $p->delivered_at] : null,
                    'items' => $items->map(fn ($i) => ['id' => $i->id, 'name' => $i->name, 'quantity' => $i->quantity, 'unit' => $i->unit, 'subtotal' => (float) $i->subtotal])->values(),
                ])->values(),
            ];
        })->filter(fn ($o) => $o['can_cancel'] || $o['sellers']->contains(fn ($s) => $s['can_report'] || $s['can_request_cancel'] || $s['cancel_state'] === 'pending'))->values();

        return \Inertia\Inertia::render('cancellations-refunds', [
            'open' => $open,
            'reasons' => Dispute::REASONS,
            'payout' => $request->user()->payoutAccount(),
            'disputes' => Dispute::with('seller:id,name')->where('buyer_id', $me)->latest()->get()->map(fn ($d) => [
                'id' => $d->id, 'order_id' => $d->order_id, 'order' => 'FL-' . str_pad($d->order_id, 5, '0', STR_PAD_LEFT), 'seller' => $d->seller?->name,
                'reason' => Dispute::REASONS[$d->reason] ?? $d->reason, 'status' => $d->status, 'seller_response' => $d->seller_response,
                'resolution_note' => $d->resolution_note, 'when' => $d->created_at->diffForHumans(), 'photo' => $d->photoUrl(),
            ]),
            'cancelled' => Order::where('user_id', $me)->where('status', 'cancelled')->latest()->get()->map(fn ($o) => [
                'id' => $o->id, 'order' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT), 'total' => (float) $o->total, 'when' => $o->updated_at->diffForHumans(),
                'refunded' => $o->payment_status === 'refunded',
            ]),
        ]);
    }

    /* Seller already accepted: the buyer can only ask, and the seller decides */
    public function requestCancel(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'seller_id' => ['required', 'integer'],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $payout = $order->payouts()->where('seller_id', $data['seller_id'])->firstOrFail();
        abort_unless($payout->canRequestCancel($order), 422, 'Cancellation can no longer be requested for this order.');

        $payout->update(['cancel_requested_at' => now(), 'cancel_reason' => $data['reason']]);
        Billing::log($order, 'cancel_requested', $payout, null, $data['reason'], $request->user()->id);
        Notify::send($payout->seller_id, 'Cancellation request for ' . Notify::number($order->id), 'The buyer asks to cancel order ' . Notify::number($order->id) . ": {$data['reason']}. Approve or decline it in Incoming Orders.", '/farmer/orders');

        return back();
    }

    /* Buyer reports a problem with one seller's part of an order */
    public function store(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'seller_id' => ['required', 'integer'],
            'reason' => ['required', Rule::in(array_keys(Dispute::REASONS))],
            'details' => ['required', 'string', 'min:10', 'max:1000'],
            'photo' => ['nullable', 'image', 'max:4096'],
        ]);

        $payout = $order->payouts()->where('seller_id', $data['seller_id'])->firstOrFail();

        abort_if($payout->status === 'refunded', 422, 'This order was already refunded.');
        abort_if($payout->fulfillment_status === 'pending', 422, 'The seller has not accepted yet. Cancel the order instead.');
        abort_unless($payout->reportWindowOpen(), 422, 'Problems must be reported within ' . Payout::REPORT_DAYS . ' days of the seller shipping it.');
        abort_if(Dispute::where('payout_id', $payout->id)->whereIn('status', ['open', 'escalated'])->exists(), 422, 'There is already an open report for this order.');

        $dispute = Dispute::create([
            'order_id' => $order->id, 'payout_id' => $payout->id, 'buyer_id' => $request->user()->id, 'seller_id' => $payout->seller_id,
            'reason' => $data['reason'], 'details' => $data['details'], 'photo_path' => Uploads::store($request->file('photo'), 'dispute-photos', 'local'),
        ]);
        Billing::log($order, 'dispute_opened', $payout, (float) $payout->gross, "Dispute #{$dispute->id}: {$data['reason']}", $request->user()->id);
        Notify::send($payout->seller_id, 'Problem reported on ' . Notify::number($order->id), 'The buyer reported a problem with order ' . Notify::number($order->id) . '. Please respond within ' . Dispute::SELLER_REPLY_HOURS . ' hours, or it goes to FarmLinked.', '/farmer/orders?tab=reported');

        return back();
    }

    /* Seller agrees to refund, or disputes it (goes to the admin) */
    public function respond(Request $request, Dispute $dispute)
    {
        abort_unless($dispute->seller_id === $request->user()->id && $dispute->status === 'open', 403);

        $data = $request->validate([
            'action' => ['required', 'in:refund,contest'],
            'note' => ['required_if:action,contest', 'nullable', 'string', 'max:1000'],
        ]);

        if ($data['action'] === 'refund') {
            Refunds::resolve($dispute, 'refund', 'seller', $request->user()->id, $data['note'] ?? 'Seller agreed to refund');
            Notify::send($dispute->buyer_id, 'Refund for ' . Notify::number($dispute->order_id), 'The seller agreed to refund your report on order ' . Notify::number($dispute->order_id) . '.', '/cancellations-refunds');
        } else {
            $dispute->update(['status' => 'escalated', 'seller_response' => $data['note']]);
            Billing::log($dispute->order_id, 'dispute_escalated', $dispute->payout, null, "Dispute #{$dispute->id} sent to admin", $request->user()->id);
            Notify::send($dispute->buyer_id, 'Your report on ' . Notify::number($dispute->order_id), 'The seller disagreed, so FarmLinked will decide your report on order ' . Notify::number($dispute->order_id) . '. The money stays held until then.', '/cancellations-refunds');
        }

        return back();
    }

    /* Buyer cancels before any seller accepted */
    public function cancel(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);
        abort_unless($order->canCancel(), 422, 'A seller already accepted this order, so it cannot be cancelled. Report a problem instead.');

        Refunds::cancelOrder($order->load(['payouts', 'items.product']), $request->user()->id);
        foreach ($order->fresh()->status === 'cancelled' ? $order->payouts : [] as $p) { // not when a seller accepted in the same moment
            Notify::send($p->seller_id, Notify::number($order->id) . ' was cancelled', 'The buyer cancelled order ' . Notify::number($order->id) . ' before you accepted it. The stock was put back.', '/farmer/orders');
        }

        return back();
    }
}

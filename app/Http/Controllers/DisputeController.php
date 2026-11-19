<?php

namespace App\Http\Controllers;

use App\Models\Dispute;
use App\Models\Order;
use App\Models\Payout;
use App\Support\Billing;
use App\Support\Refunds;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DisputeController extends Controller
{
    private const WINDOW_DAYS = 14;

    /* Buyer's page: their reports and cancelled orders */
    public function mine(Request $request)
    {
        $me = $request->user()->id;

        return \Inertia\Inertia::render('cancellations-refunds', [
            'disputes' => Dispute::with('seller:id,name')->where('buyer_id', $me)->latest()->get()->map(fn ($d) => [
                'id' => $d->id, 'order_id' => $d->order_id, 'order' => 'FL-' . str_pad($d->order_id, 5, '0', STR_PAD_LEFT), 'seller' => $d->seller?->name,
                'reason' => Dispute::REASONS[$d->reason] ?? $d->reason, 'status' => $d->status, 'seller_response' => $d->seller_response,
                'resolution_note' => $d->resolution_note, 'when' => $d->created_at->diffForHumans(),
            ]),
            'cancelled' => Order::where('user_id', $me)->where('status', 'cancelled')->latest()->get()->map(fn ($o) => [
                'id' => $o->id, 'order' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT), 'total' => (float) $o->total, 'when' => $o->updated_at->diffForHumans(),
                'refunded' => $o->payment_status === 'refunded',
            ]),
        ]);
    }

    /* Buyer reports a problem with one seller's part of an order */
    public function store(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'seller_id' => ['required', 'integer'],
            'reason' => ['required', Rule::in(array_keys(Dispute::REASONS))],
            'details' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        $payout = $order->payouts()->where('seller_id', $data['seller_id'])->firstOrFail();

        abort_if($payout->status === 'refunded', 422, 'This order was already refunded.');
        abort_if($payout->fulfillment_status === 'pending', 422, 'The seller has not accepted yet. Cancel the order instead.');
        abort_if($order->created_at->lt(now()->subDays(self::WINDOW_DAYS)), 422, 'Problems must be reported within ' . self::WINDOW_DAYS . ' days of the order.');
        abort_if(Dispute::where('payout_id', $payout->id)->whereIn('status', ['open', 'escalated'])->exists(), 422, 'There is already an open report for this order.');

        $dispute = Dispute::create([
            'order_id' => $order->id, 'payout_id' => $payout->id, 'buyer_id' => $request->user()->id, 'seller_id' => $payout->seller_id,
            'reason' => $data['reason'], 'details' => $data['details'],
        ]);
        Billing::log($order, 'dispute_opened', $payout, (float) $payout->gross, "Dispute #{$dispute->id}: {$data['reason']}", $request->user()->id);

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
        } else {
            $dispute->update(['status' => 'escalated', 'seller_response' => $data['note']]);
            Billing::log($dispute->order_id, 'dispute_escalated', $dispute->payout, null, "Dispute #{$dispute->id} sent to admin", $request->user()->id);
        }

        return back();
    }

    /* Buyer cancels before any seller accepted */
    public function cancel(Request $request, Order $order)
    {
        abort_unless($order->user_id === $request->user()->id, 403);
        abort_unless(in_array($order->status, ['pending', 'processing']) && $order->payouts()->where('fulfillment_status', '!=', 'pending')->doesntExist(), 422, 'A seller already accepted this order, so it cannot be cancelled. Report a problem instead.');

        Refunds::cancelOrder($order->load(['payouts', 'items.product']), $request->user()->id);

        return back();
    }
}

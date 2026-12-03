<?php

namespace App\Support;

use App\Models\Dispute;
use App\Models\Order;
use App\Models\Payout;
use Illuminate\Support\Facades\DB;

/**
 * Refunds and cancellations. Money side is logged in billing_logs; with a real gateway the refund call goes in refundPayout().
 * shortcut: refunds are bookkeeping only (the payment is a mock), call the gateway's refund API here before going live.
 */
class Refunds
{
    /** Refund one seller's part of an order: buyer gets the sale back, the seller's net and FarmLinked's commission are reversed. */
    public static function refundPayout(Payout $p, ?int $actorId, string $note): void
    {
        if ($p->status === 'refunded') {
            return;
        }

        $wasPaidOnline = $p->mode === 'release' && in_array($p->status, ['holding', 'released']);
        $wasReleased = $p->status === 'released'; // held money never reached the seller, so there is nothing to reverse
        $hadCommission = in_array($p->status, ['released', 'collected']);

        $p->update(['status' => 'refunded', 'done_at' => now()]);

        Billing::log($p->order_id, $wasPaidOnline ? 'refund_issued' : 'refund_recorded', $p, (float) $p->gross, $note, $actorId);
        if ($wasReleased) {
            Billing::log($p->order_id, 'payout_reversed', $p, (float) $p->net);
        }
        if ($hadCommission) {
            Billing::log($p->order_id, 'commission_reversed', $p, (float) $p->commission);
        }

        $order = $p->order;
        if ($order->payouts()->where('status', '!=', 'refunded')->doesntExist()) {
            $order->update(['payment_status' => $order->payment_method === 'online' ? 'refunded' : 'cancelled']);
        }
    }

    /** One seller drops out of an order (rejected, expired, suspended, failed delivery): refund their part, put their stock back, update the order. $event names why in the billing log. */
    public static function rejectPayout(Payout $p, ?int $actorId, string $note, string $event = 'seller_rejected'): void
    {
        DB::transaction(function () use ($p, $actorId, $note, $event) {
            $p = Payout::lockForUpdate()->findOrFail($p->id); // a buyer cancel at the same moment must not restock twice
            if ($p->status === 'refunded') {
                return;
            }
            Billing::log($p->order_id, $event, $p, null, $note, $actorId);
            self::refundPayout($p, $actorId, $note);

            foreach ($p->order->items()->where('seller_id', $p->seller_id)->with('product')->get() as $i) {
                $i->product?->increment('stock', (float) $i->base_qty);
            }
            $p->order->syncFulfillment();
        });
    }

    /** Buyer cancels before any seller accepted: refund what was paid and put the stock back. */
    public static function cancelOrder(Order $order, ?int $actorId): void
    {
        DB::transaction(function () use ($order, $actorId) {
            // same lock order as rejectPayout (payouts, then the order): a double click, a seller accept or reject, or the expiry job waits here
            $payouts = Payout::where('order_id', $order->id)->orderBy('id')->lockForUpdate()->get();
            $order = Order::lockForUpdate()->findOrFail($order->id);
            $live = $payouts->where('status', '!=', 'refunded');
            if ($order->status === 'cancelled' || $live->contains(fn (Payout $p) => $p->fulfillment_status !== 'pending')) {
                return; // already cancelled, or a seller accepted in the meantime
            }

            foreach ($live as $p) {
                if (in_array($p->status, ['holding', 'released'])) {
                    self::refundPayout($p, $actorId, 'Order cancelled by the buyer');
                } else {
                    $p->update(['status' => 'refunded', 'done_at' => now()]); // cash / unpaid: nothing was paid, commission cancelled
                    Billing::log($order, 'order_cancelled', $p, null, 'Cash or unpaid order cancelled', $actorId);
                }
            }

            // sellers who already dropped out (rejectPayout) put their own stock back
            foreach ($order->items()->whereIn('seller_id', $live->pluck('seller_id'))->with('product')->get() as $i) {
                $i->product?->increment('stock', (float) $i->base_qty);
            }

            $order->update(['status' => 'cancelled', 'payment_status' => $order->payment_status === 'paid' ? 'refunded' : 'cancelled']);
            Billing::log($order, 'order_cancelled', null, (float) $order->total, null, $actorId);
        });
    }

    public static function resolve(Dispute $d, string $outcome, string $by, ?int $actorId, ?string $note): void
    {
        DB::transaction(function () use ($d, $outcome, $by, $actorId, $note) {
            // payout first, then the report: a double click or a seller and an admin deciding at once settle it only once
            $payout = Payout::lockForUpdate()->findOrFail($d->payout_id);
            $d = Dispute::lockForUpdate()->findOrFail($d->id);
            if (! $d->isActive()) {
                return;
            }

            if ($outcome === 'refund') {
                self::refundPayout($payout, $actorId, "Dispute #{$d->id} refunded by {$by}");
            }

            if ($outcome !== 'refund') {
                Billing::release($payout, $actorId); // report rejected: the held money goes to the seller
            }
            $d->update(['status' => $outcome === 'refund' ? 'refunded' : 'rejected', 'resolved_by' => $by, 'resolution_note' => $note, 'resolved_at' => now()]);
            Billing::log($d->order_id, $outcome === 'refund' ? 'dispute_refunded' : 'dispute_rejected', $payout, null, "Dispute #{$d->id} ({$by})", $actorId);
        });
    }
}

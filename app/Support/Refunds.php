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

        $wasPaidOnline = $p->mode === 'release' && $p->status === 'released';
        $hadCommission = in_array($p->status, ['released', 'collected']);

        $p->update(['status' => 'refunded', 'done_at' => now()]);

        Billing::log($p->order_id, $wasPaidOnline ? 'refund_issued' : 'refund_recorded', $p, (float) $p->gross, $note, $actorId);
        if ($wasPaidOnline) {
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

    /** Buyer cancels before any seller accepted: refund what was paid and put the stock back. */
    public static function cancelOrder(Order $order, int $actorId): void
    {
        DB::transaction(function () use ($order, $actorId) {
            foreach ($order->payouts as $p) {
                if ($p->status === 'released') {
                    self::refundPayout($p, $actorId, 'Order cancelled by the buyer');
                } else {
                    $p->update(['status' => 'refunded', 'done_at' => now()]); // cash / unpaid: nothing was paid, commission cancelled
                    Billing::log($order, 'order_cancelled', $p, null, 'Cash or unpaid order cancelled', $actorId);
                }
            }

            foreach ($order->items as $i) {
                $i->product?->increment('stock', (float) $i->base_qty);
            }

            $order->update(['status' => 'cancelled', 'payment_status' => $order->payment_status === 'paid' ? 'refunded' : 'cancelled']);
            Billing::log($order, 'order_cancelled', null, (float) $order->total, null, $actorId);
        });
    }

    public static function resolve(Dispute $d, string $outcome, string $by, ?int $actorId, ?string $note): void
    {
        DB::transaction(function () use ($d, $outcome, $by, $actorId, $note) {
            if ($outcome === 'refund') {
                self::refundPayout($d->payout, $actorId, "Dispute #{$d->id} refunded by {$by}");
            }

            $d->update(['status' => $outcome === 'refund' ? 'refunded' : 'rejected', 'resolved_by' => $by, 'resolution_note' => $note, 'resolved_at' => now()]);
            Billing::log($d->order_id, $outcome === 'refund' ? 'dispute_refunded' : 'dispute_rejected', $d->payout, null, "Dispute #{$d->id} ({$by})", $actorId);
        });
    }
}

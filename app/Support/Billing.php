<?php

namespace App\Support;

use App\Models\BillingLog;
use App\Models\Order;
use App\Models\Payout;
use Illuminate\Support\Str;

/**
 * Money flow: the buyer pays online -> the seller's net is paid out right away and the commission is FarmLinked's profit.
 * Nothing is held and nobody approves anything. The buyer's "received" click only completes the order.
 */
class Billing
{
    public static function log(Order|int $order, string $event, ?Payout $payout = null, ?float $amount = null, ?string $note = null, ?int $actorId = null): void
    {
        BillingLog::create([
            'order_id' => $order instanceof Order ? $order->id : $order,
            'payout_id' => $payout?->id,
            'actor_id' => $actorId,
            'event' => $event,
            'amount' => $amount,
            'note' => $note,
        ]);
    }

    /** Online payment received: log it, write the billing statement, pay every seller their net and book the commission. */
    public static function paymentSecured(Order $order, ?int $actorId): void
    {
        self::log($order, 'payment_secured', null, (float) $order->total, $order->payment_reference, $actorId);
        self::statements($order);

        foreach ($order->payouts as $p) {
            $p->update(['status' => 'released', 'reference' => 'PAYOUT-' . strtoupper(Str::random(8)), 'done_at' => now()]);
            self::log($order, 'payout_released', $p, (float) $p->net, $p->reference);
            self::log($order, 'commission_earned', $p, (float) $p->commission);
        }
    }

    /** Automatic billing breakdown: one line per seller with sale, commission and seller net. */
    public static function statements(Order $order): void
    {
        foreach ($order->payouts as $p) {
            self::log($order, 'billing_statement', $p, (float) $p->gross,
                sprintf('Sale %.2f, commission %.2f (%d%%), seller net %.2f', $p->gross, $p->commission, Platform::COMMISSION_RATE * 100, $p->net));
        }
    }

    /** Buyer confirmed the order arrived (completes it; no money moves here). */
    public static function receive(Payout $p, ?int $actorId = null): bool
    {
        if ($p->received_at || $p->fulfillment_status !== 'shipped') {
            return false;
        }

        $p->update(['received_at' => now()]);
        self::log($p->order_id, 'buyer_confirmed', $p, null, null, $actorId);

        return true;
    }
}

<?php

namespace App\Support;

use App\Models\BillingLog;
use App\Models\Dispute;
use App\Models\Order;
use App\Models\Payout;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Money flow: the buyer pays online -> FarmLinked HOLDS the money -> the buyer confirms receipt -> the money is released
 * (seller gets the net, FarmLinked keeps the commission). If the buyer files a report, the money stays held until it is decided.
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

    /** Online payment received: log it, write the billing statement, and hold every seller's share. */
    public static function paymentSecured(Order $order, ?int $actorId): void
    {
        self::log($order, 'payment_secured', null, (float) $order->total, $order->payment_reference, $actorId);
        self::statements($order);

        foreach ($order->payouts as $p) {
            $p->update(['status' => 'holding']);
            self::log($order, 'payment_held', $p, (float) $p->gross);
        }
    }

    /** Pay the seller their net and book the commission. Only held money can be released. */
    public static function release(Payout $p, ?int $actorId = null): bool
    {
        if ($p->status !== 'holding') {
            return false;
        }

        $p->update(['status' => 'released', 'reference' => 'PAYOUT-' . strtoupper(Str::random(8)), 'done_at' => now()]);
        self::log($p->order_id, 'payout_released', $p, (float) $p->net, $p->reference, $actorId);
        self::log($p->order_id, 'commission_earned', $p, (float) $p->commission);

        return true;
    }

    /** Automatic billing breakdown: one line per seller with sale, commission and seller net. */
    public static function statements(Order $order): void
    {
        foreach ($order->payouts as $p) {
            self::log($order, 'billing_statement', $p, (float) $p->gross,
                sprintf('Sale %.2f, commission %.2f (%d%%), seller net %.2f', $p->gross, $p->commission, Platform::COMMISSION_RATE * 100, $p->net));
        }
    }

    /** Buyer confirmed the order arrived: completes it and releases the held money, unless a report is still open. */
    public static function receive(Payout $p, ?int $actorId = null): bool
    {
        // row lock: a double click sends two requests at once, and only one may confirm and release
        return DB::transaction(function () use ($p, $actorId) {
            $p = Payout::lockForUpdate()->findOrFail($p->id);
            if ($p->received_at || $p->fulfillment_status !== 'shipped' || $p->status === 'refunded') {
                return false;
            }

            $p->update(['received_at' => now()]);
            self::log($p->order_id, 'buyer_confirmed', $p, null, null, $actorId);

            if (Dispute::where('payout_id', $p->id)->whereIn('status', ['open', 'escalated'])->doesntExist()) {
                self::release($p, $actorId);
            }

            return true;
        });
    }
}

<?php

use App\Models\Order;
use App\Models\Payout;
use App\Support\Billing;
use App\Support\Refunds;
use App\Support\Uploads;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Held money must not wait forever: refund what the seller never accepted, release what the buyer never confirmed.
Artisan::command('orders:expire', function () {
    $unpaid = Order::with(['payouts', 'items.product'])->where('payment_status', 'awaiting_payment')->where('created_at', '<', now()->subDay())->get();
    $unpaid->each(fn ($o) => Refunds::cancelOrder($o, null)); // never paid: free the reserved stock

    $ignored = Payout::where('fulfillment_status', 'pending')->whereIn('status', ['holding', 'commission_due'])->where('created_at', '<', now()->subDays(3))->get();
    $ignored->each(function ($p) {
        Refunds::rejectPayout($p, null, 'Seller did not accept within 3 days', 'order_expired');
        $num = \App\Support\Notify::number($p->order_id);
        \App\Support\Notify::send($p->order->user_id, "Order {$num} expired", "The seller did not accept your order {$num} within 3 days, so that part was cancelled and anything you paid for it is refunded.", "/orders/{$p->order_id}/confirmation");
    });

    // auto-confirm 7 days after shipping; an open report still keeps the money held (Billing::receive checks it)
    $done = Payout::where('fulfillment_status', 'shipped')->whereNull('received_at')->where('status', '!=', 'refunded')->where('shipped_at', '<', now()->subDays(7))->get();
    $done->each(fn ($p) => Billing::receive($p, null));

    \App\Models\Dispute::escalateOverdue();

    $this->info("Cancelled {$unpaid->count()} unpaid, refunded {$ignored->count()} unaccepted, confirmed {$done->count()} delivered.");
})->purpose('Expire orders that sellers or buyers left waiting');

// onOneServer: the /cron route and schedule:work (docker/start.sh) may both fire in the same minute; only one runs each job
Schedule::command('orders:expire')->hourly()->onOneServer();
Schedule::command('products:archive-expired')->daily()->onOneServer();

Artisan::command('uploads:restore', function () {
    $this->info(Uploads::restore().' uploads restored from the database.');
})->purpose('Write uploads kept in the database back to disk (run on boot)');

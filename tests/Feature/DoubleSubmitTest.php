<?php

namespace Tests\Feature;

use App\Models\BillingLog;
use App\Models\Dispute;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Refunds;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Money and stock actions run twice (double click, two tabs, the expiry job at the same moment).
 * Each call gets the stale model the second request would have loaded, so the guard inside the locked transaction is what stops it.
 */
class DoubleSubmitTest extends TestCase
{
    use RefreshDatabase;

    /** Online order from two farmers, paid; each product had 10 in stock and sold 2. */
    private function paidOrder(): array
    {
        $buyer = User::factory()->create();
        $farmers = [User::factory()->create(['role' => 'farmer']), User::factory()->create(['role' => 'farmer'])];
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 4, 'total' => 200, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $products = [];
        foreach ($farmers as $f) {
            $products[] = $p = Product::create(['user_id' => $f->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 8]);
            $order->items()->create(['product_id' => $p->id, 'seller_id' => $f->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 2, 'base_qty' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
            $order->payouts()->create(['seller_id' => $f->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);
        }
        $this->actingAs($buyer)->post('/pay/sandbox', ['orders' => [$order->id], 'channel' => 'gcash', 'result' => 'paid']);

        return [$buyer, $farmers, $order->fresh(), $products];
    }

    public function test_cancelling_twice_restocks_and_refunds_once(): void
    {
        [, , $order, $products] = $this->paidOrder();
        $stale = $order->load('payouts');

        Refunds::cancelOrder($stale, null);
        Refunds::cancelOrder($stale, null);

        $this->assertSame(10.0, (float) $products[0]->fresh()->stock);
        $this->assertSame(1, BillingLog::where('event', 'order_cancelled')->whereNull('payout_id')->count());
        $this->assertSame(2, BillingLog::where('event', 'refund_issued')->count(), 'one refund per seller, not two');
    }

    public function test_cancel_after_one_seller_rejected_does_not_restock_that_seller_again(): void
    {
        [, , $order, $products] = $this->paidOrder();

        Refunds::rejectPayout($order->payouts[0], null, 'out of stock');
        Refunds::cancelOrder($order->fresh(), null);

        $this->assertSame(10.0, (float) $products[0]->fresh()->stock, 'rejected seller restocked once');
        $this->assertSame(10.0, (float) $products[1]->fresh()->stock);
        $this->assertSame('cancelled', $order->fresh()->status);
    }

    public function test_cancel_is_ignored_once_a_seller_accepted(): void
    {
        [, , $order, $products] = $this->paidOrder();
        $stale = $order->load('payouts');
        $order->payouts[0]->update(['fulfillment_status' => 'confirmed']); // the seller got there first

        Refunds::cancelOrder($stale, null);

        $this->assertNotSame('cancelled', $order->fresh()->status);
        $this->assertSame(8.0, (float) $products[0]->fresh()->stock);
    }

    public function test_payment_after_cancel_does_not_revive_the_order(): void
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);

        // the payment page was opened, then the expiry job cancelled the order before the buyer pressed Pay
        $markPaid = (new \ReflectionMethod(\App\Http\Controllers\CheckoutController::class, 'markPaid'));
        Refunds::cancelOrder($order->fresh(), null);
        $this->assertFalse($markPaid->invoke(app(\App\Http\Controllers\CheckoutController::class), $order, 'gcash', $buyer->id));

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertFalse(BillingLog::where('event', 'payment_secured')->exists());
    }

    public function test_paying_twice_logs_the_payment_once(): void
    {
        [$buyer, , $order] = $this->paidOrder();
        $markPaid = (new \ReflectionMethod(\App\Http\Controllers\CheckoutController::class, 'markPaid'));

        $this->assertFalse($markPaid->invoke(app(\App\Http\Controllers\CheckoutController::class), $order, 'gcash', $buyer->id));
        $this->assertSame(1, BillingLog::where('event', 'payment_secured')->count());
    }

    public function test_resolving_a_dispute_twice_refunds_once_and_a_late_reject_is_ignored(): void
    {
        [$buyer, $farmers, $order] = $this->paidOrder();
        $payout = $order->payouts[0];
        $payout->update(['fulfillment_status' => 'shipped']);
        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $farmers[0]->id, 'reason' => 'damaged', 'details' => 'Half were spoiled'])->assertRedirect();
        $stale = Dispute::first();

        Refunds::resolve($stale, 'refund', 'seller', $farmers[0]->id, null);
        Refunds::resolve($stale, 'refund', 'seller', $farmers[0]->id, null);
        Refunds::resolve($stale, 'reject', 'admin', null, 'late');

        $this->assertSame('refunded', $stale->fresh()->status);
        $this->assertSame(1, BillingLog::where('event', 'refund_issued')->count());
        $this->assertFalse(BillingLog::where('event', 'payout_released')->exists());
    }

    public function test_collecting_commission_twice_logs_it_once(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $farmer = User::factory()->create(['role' => 'farmer']);
        $order = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'completed',
            'payment_method' => 'cod', 'payment_status' => 'unpaid']);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'collect', 'status' => 'commission_due']);

        $this->actingAs($admin)->post("/admin/payouts/{$payout->id}/collect")->assertRedirect();
        $this->actingAs($admin)->post("/admin/payouts/{$payout->id}/collect")->assertStatus(422);

        $this->assertSame(1, BillingLog::where('event', 'commission_collected')->count());
    }
}

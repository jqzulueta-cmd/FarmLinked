<?php

namespace Tests\Feature;

use App\Models\BillingLog;
use App\Models\Dispute;
use App\Models\Order;
use App\Models\Payout;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DisputeTest extends TestCase
{
    use RefreshDatabase;

    /** A paid online order: buyer, farmer, product (stock 10, 2 sold), money held by FarmLinked. */
    private function paid(string $fulfillment = 'pending'): array
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 8]);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'processing',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $order->items()->create(['product_id' => $product->id, 'seller_id' => $farmer->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 2, 'base_qty' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);
        $this->actingAs($buyer)->post('/pay/sandbox', ['orders' => [$order->id], 'channel' => 'gcash', 'result' => 'paid']);
        $payout->update(['fulfillment_status' => $fulfillment]);

        return [$buyer, $farmer, $order, $payout->fresh(), $product];
    }

    public function test_cancel_before_seller_accepts_refunds_and_restores_stock(): void
    {
        [$buyer, , $order, $payout, $product] = $this->paid('pending');

        $this->actingAs($buyer)->post("/orders/{$order->id}/cancel")->assertRedirect();

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame('refunded', $order->fresh()->payment_status);
        $this->assertSame('refunded', $payout->fresh()->status);
        $this->assertSame(10.0, (float) $product->fresh()->stock);
        $this->assertTrue(BillingLog::where('event', 'refund_issued')->where('amount', 100)->exists());
        $this->assertFalse(BillingLog::where('event', 'commission_reversed')->exists(), 'money was only held, so no commission was ever earned');
    }

    public function test_cannot_cancel_after_seller_accepted(): void
    {
        [$buyer, , $order] = $this->paid('confirmed');

        $this->actingAs($buyer)->post("/orders/{$order->id}/cancel")->assertStatus(422);
    }

    public function test_seller_agrees_to_refund(): void
    {
        [$buyer, $farmer, $order, $payout] = $this->paid('shipped');

        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $farmer->id, 'reason' => 'damaged', 'details' => 'Half were spoiled'])->assertRedirect();
        $d = Dispute::first();
        $this->assertSame('open', $d->status);

        // a second report on the same order is refused while one is active
        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $farmer->id, 'reason' => 'damaged', 'details' => 'Half were spoiled again'])->assertStatus(422);

        $this->actingAs($farmer)->post("/disputes/{$d->id}/respond", ['action' => 'refund'])->assertRedirect();

        $this->assertSame('refunded', $d->fresh()->status);
        $this->assertSame('refunded', $payout->fresh()->status);
        $this->assertSame(0.0, (float) Payout::whereIn('status', ['released', 'collected'])->sum('commission'), 'commission no longer counts as profit');
    }

    public function test_contested_dispute_goes_to_admin_who_can_reject(): void
    {
        [$buyer, $farmer, $order, $payout] = $this->paid('shipped');
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $farmer->id, 'reason' => 'not_received', 'details' => 'Nothing arrived at all'])->assertRedirect();
        $d = Dispute::first();

        $this->actingAs($farmer)->post("/disputes/{$d->id}/respond", ['action' => 'contest'])->assertSessionHasErrors('note');
        $this->actingAs($farmer)->post("/disputes/{$d->id}/respond", ['action' => 'contest', 'note' => 'Delivered, buyer signed'])->assertRedirect();
        $this->assertSame('escalated', $d->fresh()->status);

        $this->actingAs($admin)->post("/admin/disputes/{$d->id}/resolve", ['outcome' => 'reject', 'note' => 'Proof of delivery seen'])->assertRedirect();

        $this->assertSame('rejected', $d->fresh()->status);
        $this->assertSame('released', $payout->fresh()->status, 'seller keeps the money');
    }

    public function test_only_the_orders_seller_can_respond_and_buyer_cannot_report_pending_orders(): void
    {
        [$buyer, $farmer, $order] = $this->paid('pending');

        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $farmer->id, 'reason' => 'damaged', 'details' => 'Cannot report yet'])->assertStatus(422);

        [$buyer2, $farmer2, $order2] = $this->paid('shipped');
        $this->actingAs($buyer2)->post("/orders/{$order2->id}/dispute", ['seller_id' => $farmer2->id, 'reason' => 'damaged', 'details' => 'Spoiled on arrival'])->assertRedirect();
        $d = Dispute::first();

        $this->actingAs($buyer2)->post("/disputes/{$d->id}/respond", ['action' => 'refund'])->assertForbidden();
        $this->actingAs(User::factory()->create())->post("/orders/{$order2->id}/dispute", ['seller_id' => $farmer2->id, 'reason' => 'damaged', 'details' => 'Not even my order'])->assertForbidden();
    }

    public function test_seller_earnings_page_totals_exclude_refunds(): void
    {
        [$buyer, $farmer, $order] = $this->paid('shipped');
        $this->actingAs($buyer)->post("/orders/{$order->id}/received"); // released: sale 100, commission 5
        [$buyer2, $farmer2, $order2] = $this->paid('pending');
        $this->actingAs($buyer2)->post("/orders/{$order2->id}/cancel");  // refunded, must not count

        $this->actingAs($farmer)->get('/farmer/earnings')->assertInertia(fn ($p) => $p
            ->where('stats.sales', 100)->where('stats.commission', 5)->where('stats.net', 95)->where('stats.orders', 1)->where('stats.refunded', 0));

        $this->actingAs($farmer2)->get('/farmer/earnings')->assertInertia(fn ($p) => $p
            ->where('stats.sales', 0)->where('stats.refunded', 100));

        $this->actingAs(User::factory()->create())->get('/farmer/earnings')->assertForbidden();
    }
}

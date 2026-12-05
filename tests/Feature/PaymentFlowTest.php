<?php

namespace Tests\Feature;

use App\Models\BillingLog;
use App\Models\Order;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentFlowTest extends TestCase
{
    use RefreshDatabase;

    private function paidOrder(): array
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);

        // a bad QR reference is refused; a 13-digit one is kept on the order
        $this->actingAs($buyer)->post('/pay/sandbox', ['orders' => [$order->id], 'channel' => 'gcash', 'result' => 'paid', 'reference' => '12ab'])->assertSessionHasErrors('reference');
        $this->actingAs($buyer)->post('/pay/sandbox', ['orders' => [$order->id], 'channel' => 'gcash', 'result' => 'paid', 'reference' => '1234567890123'])->assertRedirect();
        $this->assertSame('DEMO-GCASH-1234567890123', $order->fresh()->payment_reference);

        return [$buyer, $farmer, $order, $payout->fresh()];
    }

    public function test_sandbox_gateway_pays_fails_and_cancels_only_for_the_buyer(): void
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);
        $finish = fn (string $result) => ['orders' => [$order->id], 'channel' => 'card', 'result' => $result];

        // "Pay now" opens the gateway page; nothing is paid yet
        $this->actingAs($buyer)->post("/orders/{$order->id}/pay", ['channel' => 'card'])->assertRedirect(route('pay.sandbox', ['orders' => (string) $order->id, 'channel' => 'card']));
        $this->actingAs($buyer)->get("/pay/sandbox?orders={$order->id}&channel=card")->assertInertia(fn ($p) => $p->component('payment/sandbox')->where('total', 100));
        $this->assertSame('awaiting_payment', $order->fresh()->payment_status);

        // someone else cannot open or pay it
        $other = User::factory()->create();
        $this->actingAs($other)->get("/pay/sandbox?orders={$order->id}&channel=card")->assertNotFound();
        $this->actingAs($other)->post('/pay/sandbox', $finish('paid'))->assertNotFound();

        // failed and cancelled charge nothing, are logged, and send the buyer back with a message
        $this->actingAs($buyer)->post('/pay/sandbox', $finish('failed'))->assertRedirect("/orders/{$order->id}/confirmation")->assertSessionHasErrors('payment');
        $this->actingAs($buyer)->post('/pay/sandbox', $finish('cancelled'))->assertSessionHasErrors('payment');
        $this->assertSame('awaiting_payment', $order->fresh()->payment_status);
        $this->assertTrue(BillingLog::where('event', 'payment_failed')->exists());

        // paid: held by FarmLinked; paying again finds nothing to pay
        $this->actingAs($buyer)->post('/pay/sandbox', $finish('paid'))->assertSessionHasNoErrors();
        $this->assertSame('paid', $order->fresh()->payment_status);
        $this->assertStringStartsWith('DEMO-CARD-', $order->fresh()->payment_reference);
        $this->actingAs($buyer)->post('/pay/sandbox', $finish('paid'))->assertNotFound();
    }

    public function test_money_is_held_until_buyer_confirms_then_split_95_5(): void
    {
        [$buyer, $farmer, $order, $payout] = $this->paidOrder();

        $this->assertSame('holding', $payout->status, 'FarmLinked holds the payment');
        $this->assertFalse(BillingLog::where('event', 'payout_released')->exists());
        $this->assertTrue(BillingLog::where('event', 'billing_statement')->where('amount', 100)->exists());

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect(); // accept
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect(); // ready / shipped
        $this->assertSame('holding', $payout->fresh()->status, 'shipping alone releases nothing');

        $this->actingAs($buyer)->post("/orders/{$order->id}/received")->assertRedirect();

        $this->assertNotNull($payout->fresh()->received_at);
        $this->assertSame('released', $payout->fresh()->status);
        $this->assertSame(95.0, (float) BillingLog::where('event', 'payout_released')->value('amount'));
        $this->assertSame(5.0, (float) BillingLog::where('event', 'commission_earned')->value('amount'));
    }

    public function test_cannot_confirm_before_seller_ships_and_admin_has_no_manual_release(): void
    {
        [$buyer, , $order, $payout] = $this->paidOrder();
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($buyer)->post("/orders/{$order->id}/received")->assertStatus(422);
        $this->actingAs($admin)->post("/admin/payouts/{$payout->id}/release")->assertStatus(404);
    }

    public function test_someone_else_cannot_confirm_my_order(): void
    {
        [, , $order] = $this->paidOrder();

        $this->actingAs(User::factory()->create())->post("/orders/{$order->id}/received")->assertForbidden();
    }
}

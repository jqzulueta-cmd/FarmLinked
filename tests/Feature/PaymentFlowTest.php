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

        $this->actingAs($buyer)->post("/orders/{$order->id}/pay", ['channel' => 'gcash'])->assertRedirect();

        return [$buyer, $farmer, $order, $payout->fresh()];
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

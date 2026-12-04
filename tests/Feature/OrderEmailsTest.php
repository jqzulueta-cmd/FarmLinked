<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Notifications\OrderUpdate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class OrderEmailsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->withoutDefer(); // run the after-response sends right away
    }

    /** Cash order, one farmer, waiting for the seller. */
    private function order(): array
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer', 'seller_status' => 'approved']);
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 8]);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'cod', 'payment_status' => 'unpaid', 'fulfillment' => 'delivery']);
        $order->items()->create(['product_id' => $product->id, 'seller_id' => $farmer->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 2, 'base_qty' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'collect', 'status' => 'commission_due']);

        return [$buyer, $farmer, $order, $payout];
    }

    public function test_buyer_hears_about_accept_and_ship(): void
    {
        [$buyer, $farmer, , $payout] = $this->order();

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect();
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect();

        Notification::assertSentToTimes($buyer, OrderUpdate::class, 2);
        Notification::assertSentTo($buyer, OrderUpdate::class, fn ($n) => str_contains($n->subject, 'on the way'));
        Notification::assertNothingSentTo($farmer);
    }

    public function test_buyer_hears_when_a_pre_order_ships_early(): void
    {
        [$buyer, $farmer, $order, $payout] = $this->order();
        $order->items()->first()->product->update(['harvest_date' => now('Asia/Manila')->addDays(3)->toDateString()]);

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status");
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status");

        Notification::assertSentTo($buyer, OrderUpdate::class, fn ($n) => $n->subject === "Order FL-" . str_pad($order->id, 5, '0', STR_PAD_LEFT) . ': on the way early'
            && str_contains($n->text, 'harvested early'));
        $bell = json_encode($this->actingAs($buyer)->get('/dashboard')->viewData('page')['props']['notifications']); // grouped by category
        $this->assertStringContainsString('harvested early', $bell);
    }

    public function test_private_courier_hears_when_a_pre_order_ships_early(): void
    {
        [, $farmer, $order, $payout] = $this->order();
        $order->items()->first()->product->update(['harvest_date' => now('Asia/Manila')->addDays(3)->toDateString()]);
        $mine = User::factory()->create(['role' => 'courier', 'courier_seller_id' => $farmer->id]);

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status");
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $mine->id])->assertRedirect();

        Notification::assertSentTo($mine, OrderUpdate::class, fn ($n) => str_contains($n->subject, 'pre-order ready early'));
        $bell = json_encode($this->actingAs($mine)->get('/courier')->viewData('page')['props']['notifications']);
        $this->assertStringContainsString('harvested early', $bell);
    }

    public function test_shared_courier_hears_when_a_pre_order_ships_early(): void
    {
        [, $farmer, $order, $payout] = $this->order();
        $order->items()->first()->product->update(['harvest_date' => now('Asia/Manila')->addDays(3)->toDateString()]);
        $shared = User::factory()->create(['role' => 'courier']);

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status");
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $shared->id])->assertRedirect();

        Notification::assertSentTo($shared, OrderUpdate::class, fn ($n) => str_contains($n->subject, 'pre-order ready early'));
        $bell = json_encode($this->actingAs($shared)->get('/courier')->viewData('page')['props']['notifications']);
        $this->assertStringContainsString('harvested early', $bell);
    }

    public function test_seller_hears_when_the_buyer_cancels(): void
    {
        [$buyer, $farmer, $order] = $this->order();

        $this->actingAs($buyer)->post("/orders/{$order->id}/cancel")->assertRedirect();

        Notification::assertSentTo($farmer, OrderUpdate::class, fn ($n) => str_contains($n->subject, 'cancelled'));
    }

    public function test_switching_emails_off_stops_them(): void
    {
        [$buyer, $farmer, , $payout] = $this->order();
        $this->actingAs($buyer)->patch('/settings/profile', ['name' => $buyer->name, 'email' => $buyer->email, 'email_order_updates' => false])->assertRedirect();

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect();

        Notification::assertNothingSentTo($buyer);
    }
}

<?php

namespace Tests\Feature;

use App\Models\BillingLog;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Delivery;
use App\Support\Refunds;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DeliveryFeeTest extends TestCase
{
    use RefreshDatabase;

    private function cart(): array
    {
        DB::table('settings')->insert([['key' => 'min_kg', 'value' => '1'], ['key' => 'max_km', 'value' => '50']]);
        $farmer = User::factory()->create(['role' => 'farmer']);
        $farmer->forceFill(['pickup_lat' => 14.60, 'pickup_lng' => 121.00])->save();
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Rice', 'price' => 50, 'unit' => 'kg', 'stock' => 100]);
        $buyer = User::factory()->create();
        CartItem::create(['user_id' => $buyer->id, 'product_id' => $product->id, 'unit' => 'kg', 'quantity' => 4]); // ₱200 of produce

        return [$buyer, $farmer];
    }

    public function test_delivery_adds_the_fee_without_commission_and_a_refund_returns_it(): void
    {
        [$buyer] = $this->cart();
        $fee = Delivery::fee(Delivery::km(14.65, 121.05, 14.60, 121.00), Delivery::feeRates());

        $this->actingAs($buyer)->post('/checkout', ['fulfillment' => 'delivery', 'address' => 'Somewhere', 'phone' => '09171234567', 'payment_method' => 'cod', 'lat' => 14.65, 'lng' => 121.05])
            ->assertSessionHasNoErrors();

        $order = Order::with('payouts')->first();
        $p = $order->payouts->first();
        $this->assertSame(127.0, $fee); // 50 + 10 x 7.7 km, rounded to the peso
        $this->assertSame(200 + $fee, (float) $order->total);
        $this->assertSame($fee, (float) $order->delivery_fee);
        $this->assertSame(200 + $fee, (float) $p->gross);
        $this->assertSame(10.0, (float) $p->commission, '5% of the produce only, not of the fee');
        $this->assertSame(200 + $fee - 10, (float) $p->net);

        Refunds::rejectPayout($p, null, 'test');
        $this->assertTrue(BillingLog::where('event', 'refund_recorded')->where('amount', 200 + $fee)->exists());
    }

    public function test_pickup_has_no_fee_and_admin_can_change_the_rates(): void
    {
        [$buyer] = $this->cart();
        $this->actingAs($buyer)->post('/checkout', ['fulfillment' => 'pickup', 'phone' => '09171234567', 'payment_method' => 'cod'])->assertSessionHasNoErrors();
        $this->assertSame(200.0, (float) Order::first()->total);

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post('/admin/delivery-fee', ['fee_base' => 30, 'fee_per_km' => 5])->assertRedirect();
        $this->actingAs($buyer)->post('/admin/delivery-fee', ['fee_base' => 0, 'fee_per_km' => 0])->assertForbidden();
        $this->assertSame(['fee_base' => 30.0, 'fee_per_km' => 5.0], Delivery::feeRates());
    }
}

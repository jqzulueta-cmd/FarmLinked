<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\SellerApplication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_online_payment_is_refused_outside_local(): void
    {
        $buyer = User::factory()->create();
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 10, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);

        $this->app['env'] = 'production';

        $this->actingAs($buyer)->withSession(['_token' => 't'])->post("/orders/{$order->id}/pay", ['_token' => 't', 'channel' => 'gcash'])->assertForbidden();
        $this->assertSame('awaiting_payment', $order->fresh()->payment_status);
    }

    public function test_approving_an_application_makes_a_farmer_and_syncs_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $user = User::factory()->create();
        $app = SellerApplication::create([
            'user_id' => $user->id, 'full_name' => 'A', 'phone' => '1', 'farm_name' => 'F', 'farm_address' => 'X',
            'crops' => 'rice', 'id_type' => 'National ID', 'id_photo_path' => 'x', 'status' => 'pending',
        ]);

        $this->actingAs($admin)->post("/admin/seller-applications/{$app->id}/approve")->assertRedirect();

        $user->refresh();
        $this->assertSame('farmer', $user->role);
        $this->assertSame('approved', $user->seller_status);
    }

    public function test_revoke_really_removes_farmer_access(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $farmer = User::factory()->create(['role' => 'farmer']);
        $farmer->forceFill(['seller_status' => 'approved'])->save();

        $this->actingAs($admin)->post("/admin/users/{$farmer->id}/revoke")->assertRedirect();

        $this->assertSame('buyer', $farmer->fresh()->role);
    }

    public function test_admin_makes_courier_a_buyer_unless_a_delivery_is_on_the_way(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $courier = User::factory()->create(['role' => 'courier']);
        $order = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 1, 'total' => 50, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'cod', 'payment_status' => 'unpaid']);
        $payout = $order->payouts()->create(['seller_id' => User::factory()->create(['role' => 'farmer'])->id, 'gross' => 50, 'commission' => 3, 'net' => 47,
            'mode' => 'collect', 'status' => 'commission_due', 'courier_id' => $courier->id, 'fulfillment_status' => 'shipped']);

        $this->actingAs($admin)->post("/admin/users/{$courier->id}/revoke")->assertSessionHasErrors('courier');
        $this->assertSame('courier', $courier->fresh()->role);

        $payout->update(['delivered_at' => now()]);
        $this->actingAs($admin)->post("/admin/users/{$courier->id}/revoke")->assertRedirect();
        $this->assertSame('buyer', $courier->fresh()->role);
    }

    public function test_receipt_shows_seller_status_and_review_flag(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create(['role' => 'farmer', 'name' => 'Rosa']);
        $product = \App\Models\Product::create(['user_id' => $seller->id, 'name' => 'Tomato', 'price' => 10, 'unit' => 'kg', 'stock' => 5]);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 10, 'address' => 'x', 'phone' => '1', 'status' => 'shipped']);
        $order->items()->create(['product_id' => $product->id, 'seller_id' => $seller->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 1, 'kg' => 1, 'unit_price' => 10, 'subtotal' => 10]);
        $order->payouts()->create(['seller_id' => $seller->id, 'gross' => 10, 'commission' => 0.5, 'net' => 9.5, 'mode' => 'collect', 'status' => 'commission_due', 'fulfillment_status' => 'shipped']);

        $this->actingAs($buyer)->get("/orders/{$order->id}/confirmation")->assertInertia(fn ($page) => $page
            ->where('order.items.0.seller', 'Rosa')
            ->where('order.items.0.seller_status', 'shipped')
            ->where('order.items.0.reviewed', false));
    }

    public function test_admin_dashboard_shows_real_profit_and_billings_page_is_gone(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $farmer = User::factory()->create(['role' => 'farmer']);
        $order = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 1, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending']);
        $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'released']);

        $this->actingAs($admin)->get('/admin')->assertInertia(fn ($p) => $p->where('stats.revenue', 5)->where('stats.unpaid', 100));
        $this->actingAs($admin)->get('/admin/billings')->assertNotFound();
    }
}

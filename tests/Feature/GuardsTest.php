<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuardsTest extends TestCase
{
    use RefreshDatabase;

    public function test_role_is_not_mass_assignable(): void
    {
        $user = User::factory()->create();
        $user->update(['role' => 'admin', 'name' => 'Changed']);

        $this->assertSame('Changed', $user->fresh()->name);
        $this->assertNotSame('admin', $user->fresh()->role);
    }

    public function test_checkout_needs_a_verified_email_once_mail_is_set_up(): void
    {
        $user = User::factory()->unverified()->create(); // tests send mail with the "array" mailer, so the check is on

        $this->actingAs($user)->get('/checkout')->assertRedirect('/verify-email');
        $this->actingAs($user)->get('/dashboard')->assertOk(); // browsing still works
    }

    public function test_revoke_only_removes_seller_access_never_admin(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $other = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->post("/admin/users/{$other->id}/revoke")->assertStatus(422);
        $this->actingAs($admin)->post("/admin/users/{$admin->id}/revoke")->assertStatus(422);
        $this->assertSame('admin', $other->fresh()->role);
    }

    public function test_product_in_an_unfinished_order_cannot_be_deleted(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer', 'seller_status' => 'approved']);
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 8]);
        $order = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'cod', 'payment_status' => 'unpaid']);
        $order->items()->create(['product_id' => $product->id, 'seller_id' => $farmer->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 2, 'base_qty' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'collect', 'status' => 'commission_due']);

        $this->actingAs($farmer)->delete("/farmer/products/{$product->id}")->assertStatus(422);
        $this->assertModelExists($product);

        $payout->update(['received_at' => now()]); // order done: now it may go
        $this->actingAs($farmer)->delete("/farmer/products/{$product->id}")->assertRedirect();
        $this->assertModelMissing($product);
    }

    public function test_deleting_a_listing_keeps_a_photo_other_listings_share(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer', 'seller_status' => 'approved']);
        $a = Product::create(['user_id' => $farmer->id, 'name' => 'A', 'price' => 50, 'unit' => 'kg', 'stock' => 8, 'photo_path' => 'products/sample.jpg']);
        Product::create(['user_id' => $farmer->id, 'name' => 'B', 'price' => 50, 'unit' => 'kg', 'stock' => 8, 'photo_path' => 'products/sample.jpg']);
        \Illuminate\Support\Facades\Storage::fake('public')->put('products/sample.jpg', 'x');

        $this->actingAs($farmer)->delete("/farmer/products/{$a->id}")->assertRedirect();

        \Illuminate\Support\Facades\Storage::disk('public')->assertExists('products/sample.jpg');
    }
}

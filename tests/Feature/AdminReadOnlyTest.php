<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminReadOnlyTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_browse_but_not_buy(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $seller = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $seller->id, 'name' => 'Corn', 'price' => 50, 'unit' => 'kg', 'stock' => 10]);

        $this->actingAs($admin)->get('/dashboard')->assertOk();
        $this->actingAs($admin)->get("/products/{$product->id}")->assertOk();

        $this->actingAs($admin)->post('/cart', ['product_id' => $product->id, 'unit' => 'kg', 'quantity' => 1])->assertForbidden();
        $this->actingAs($admin)->post("/wishlist/{$product->id}")->assertForbidden();
        $this->actingAs($admin)->post("/farmers/{$seller->id}/follow")->assertForbidden();
        $this->actingAs($admin)->get('/cart')->assertRedirect('/admin');
        $this->actingAs($admin)->get('/checkout')->assertRedirect('/admin');
        $this->assertSame(0, CartItem::count());
    }

    public function test_buyers_are_not_affected(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $seller->id, 'name' => 'Corn', 'price' => 50, 'unit' => 'kg', 'stock' => 10]);

        $this->actingAs($buyer)->post('/cart', ['product_id' => $product->id, 'unit' => 'kg', 'quantity' => 1, 'next' => 'cart'])->assertRedirect();
        $this->assertSame(1, CartItem::count());
    }
}

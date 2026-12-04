<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartAddTest extends TestCase
{
    use RefreshDatabase;

    public function test_adding_again_adds_up_but_never_past_stock(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create(['role' => 'farmer']);
        $corn = Product::create(['user_id' => $seller->id, 'name' => 'Corn', 'price' => 50, 'unit' => 'kg', 'stock' => 10]);
        $add = fn (int $qty, string $next = 'cart') => $this->actingAs($buyer)->post('/cart', ['product_id' => $corn->id, 'unit' => 'kg', 'quantity' => $qty, 'next' => $next]);

        $add(1);
        $add(1);
        $this->assertSame(2, (int) CartItem::sole()->quantity);

        $add(9)->assertSessionHasErrors(['quantity' => 'You already have 2 kg in your cart. Only 10 kg available.']);
        $this->assertSame(2, (int) CartItem::sole()->quantity);

        // "Continue to payment" buys exactly what was picked
        $add(3, 'checkout');
        $this->assertSame(3, (int) CartItem::sole()->quantity);
    }
}

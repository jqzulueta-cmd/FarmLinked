<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ListsTest extends TestCase
{
    use RefreshDatabase;

    private function order(User $buyer, User $farmer, string $status, bool $received = false): Order
    {
        $o = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 50, 'address' => 'x', 'phone' => '1', 'status' => $status,
            'payment_method' => 'cod', 'payment_status' => 'unpaid']);
        $o->items()->create(['seller_id' => $farmer->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 1, 'base_qty' => 1, 'kg' => 1, 'unit_price' => 50, 'subtotal' => 50]);
        $o->payouts()->create(['seller_id' => $farmer->id, 'gross' => 50, 'commission' => 2.5, 'net' => 47.5, 'mode' => 'collect',
            'status' => $status === 'cancelled' ? 'refunded' : 'commission_due', 'received_at' => $received ? now() : null]);

        return $o;
    }

    public function test_order_lists_keep_every_open_order_and_page_the_finished_ones(): void
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $open = $this->order($buyer, $farmer, 'pending');
        for ($i = 0; $i < 25; $i++) {
            $this->order($buyer, $farmer, $i % 2 ? 'cancelled' : 'shipped', received: true);
        }
        $open->touch(); // oldest-looking but still open: must not fall off the first page

        $this->actingAs($buyer)->get('/orders')->assertInertia(fn (Assert $p) => $p->has('orders', 21)->where('older', 20)
            ->where('orders', fn ($orders) => collect($orders)->contains('id', $open->id)));
        $this->actingAs($buyer)->get('/orders?older=40')->assertInertia(fn (Assert $p) => $p->has('orders', 26)->where('older', null));

        $this->actingAs($farmer)->get('/farmer/orders')->assertInertia(fn (Assert $p) => $p->has('orders', 21)->where('older', 20));
    }

    public function test_messages_link_to_an_unrelated_user_is_ignored(): void
    {
        $me = User::factory()->create();
        $stranger = User::factory()->create(['name' => 'Secret Name']);

        $this->actingAs($me)->get("/messages?with={$stranger->id}")
            ->assertInertia(fn (Assert $p) => $p->where('active', null)->has('threads', 0));
    }

    public function test_feed_poll_skips_the_product_list(): void
    {
        $buyer = User::factory()->create();
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());
        $poll = ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) $version, 'X-Inertia-Partial-Component' => 'dashboard', 'X-Inertia-Partial-Except' => 'products'];

        $props = $this->actingAs($buyer)->get('/dashboard', $poll)->assertOk()->json('props');

        $this->assertArrayNotHasKey('products', $props);
        $this->assertArrayHasKey('sellerStatus', $props);
    }

    public function test_stock_keeps_three_decimals(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);
        $p = Product::create(['user_id' => $farmer->id, 'name' => 'Kangkong', 'price' => 40, 'unit' => 'kg', 'stock' => 1]);

        $p->decrement('stock', 0.125);

        $this->assertSame('0.875', $p->fresh()->stock);
    }
}

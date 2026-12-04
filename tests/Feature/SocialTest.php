<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SocialTest extends TestCase
{
    use RefreshDatabase;

    private function order(User $buyer, Product $p, string $status): Order
    {
        $o = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 10, 'address' => 'x', 'phone' => '1', 'status' => $status]);
        $o->items()->create(['product_id' => $p->id, 'seller_id' => $p->user_id, 'name' => $p->name, 'unit' => 'kg', 'quantity' => 1, 'kg' => 1, 'unit_price' => 10, 'subtotal' => 10]);

        return $o;
    }

    private function product(): Product
    {
        $farmer = User::factory()->create(['role' => 'farmer']);

        return Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 10, 'unit' => 'kg', 'stock' => 5]);
    }

    public function test_review_only_after_receipt_and_only_once(): void
    {
        $buyer = User::factory()->create();
        $p = $this->product();

        $shipped = $this->order($buyer, $p, 'shipped');
        $shipped->payouts()->create(['seller_id' => $p->user_id, 'gross' => 10, 'commission' => 0.5, 'net' => 9.5, 'mode' => 'collect', 'status' => 'commission_due', 'fulfillment_status' => 'shipped']);
        $this->actingAs($buyer)->post('/reviews', ['order_id' => $shipped->id, 'product_id' => $p->id, 'rating' => 5])->assertForbidden(); // shipped but not received

        $o = $this->order($buyer, $p, 'shipped');
        $o->payouts()->create(['seller_id' => $p->user_id, 'gross' => 10, 'commission' => 0.5, 'net' => 9.5, 'mode' => 'collect', 'status' => 'commission_due', 'fulfillment_status' => 'shipped', 'received_at' => now()]);
        $this->actingAs($buyer)->post('/reviews', ['order_id' => $o->id, 'product_id' => $p->id, 'rating' => 4, 'comment' => 'ok'])->assertRedirect();
        $this->actingAs($buyer)->post('/reviews', ['order_id' => $o->id, 'product_id' => $p->id, 'rating' => 1]);

        $this->assertSame(1, DB::table('reviews')->count());
        $this->actingAs($buyer)->get("/products/{$p->id}")->assertOk();
    }

    public function test_messages_are_sent_and_marked_read(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create(['role' => 'farmer']);
        $stranger = User::factory()->create();
        $this->actingAs($a)->post('/messages', ['to' => $stranger->id, 'body' => 'hi'])->assertForbidden(); // no shared order, not a farmer
        $this->actingAs($a)->post('/messages', ['to' => $b->id, 'body' => 'hi'])->assertRedirect();
        $this->actingAs($b)->post('/messages', ['to' => $a->id, 'body' => 'hello back'])->assertRedirect(); // replying is always allowed
        DB::table('messages')->where('sender_id', $b->id)->update(['read_at' => now()]);
        $this->actingAs($a)->post('/messages', ['to' => $a->id, 'body' => 'me'])->assertSessionHasErrors('to');
        $this->actingAs($b)->get('/messages')->assertOk();
        $this->assertSame(0, DB::table('messages')->whereNull('read_at')->count());
    }

    public function test_chat_list_previews_and_profile_card(): void
    {
        $buyer = User::factory()->create(['address' => 'Secret St']);
        $farmer = User::factory()->create(['role' => 'farmer', 'address' => 'Farm Rd']);
        $this->actingAs($buyer)->post('/messages', ['to' => $farmer->id, 'body' => 'Do you have mangoes?']);

        // the buyer sees the farmer's public card with ratings and place
        $this->actingAs($buyer)->get('/messages')->assertInertia(fn ($page) => $page
            ->where('threads.0.last', 'You: Do you have mangoes?')
            ->where('profile.role', 'farmer')->where('profile.place', 'Farm Rd')->where('profile.rating', null)->where('profile.products', 0));

        // the farmer sees only the buyer's role and join date, never their address
        $this->actingAs($farmer)->get('/messages')->assertInertia(fn ($page) => $page
            ->where('threads.0.last', 'Do you have mangoes?')
            ->where('profile.role', 'buyer')->missing('profile.place')->missing('profile.rating'));
    }

    public function test_wishlist_follow_and_pages(): void
    {
        $buyer = User::factory()->create();
        $p = $this->product();

        $this->actingAs($buyer)->post("/wishlist/{$p->id}");
        $this->assertSame(1, DB::table('wishlists')->count());
        $this->actingAs($buyer)->post("/wishlist/{$p->id}");
        $this->assertSame(0, DB::table('wishlists')->count());

        $this->actingAs($buyer)->post("/farmers/{$p->user_id}/follow");
        $this->assertSame(1, DB::table('follows')->count());
        foreach (['/dashboard', '/farmers', '/wishlist', '/orders'] as $url) {
            $this->actingAs($buyer)->get($url)->assertOk();
        }
    }
}

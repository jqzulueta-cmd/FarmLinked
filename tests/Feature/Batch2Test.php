<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Admin exports and chart, low-stock warnings, courier ratings, message paging. */
class Batch2Test extends TestCase
{
    use RefreshDatabase;

    public function test_admin_downloads_csv_and_formulas_are_neutralised(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        User::factory()->create(['name' => '=HYPERLINK("http://evil")']);

        $csv = $this->actingAs($admin)->get('/admin/export/users')->assertOk()->assertDownload()->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->actingAs($admin)->get('/admin/export/orders')->assertOk();
        $this->actingAs($admin)->get('/admin')->assertInertia(fn (Assert $p) => $p->has('months', 6));
        $this->actingAs(User::factory()->create())->get('/admin/export/users')->assertForbidden();
    }

    public function test_low_stock_shows_a_badge_and_a_bell_notice(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer', 'seller_status' => 'approved']);
        Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 3, 'low_stock' => 5, 'status' => 'active']);
        Product::create(['user_id' => $farmer->id, 'name' => 'Corn', 'price' => 50, 'unit' => 'kg', 'stock' => 30, 'low_stock' => 5, 'status' => 'active']);

        $this->actingAs($farmer)->get('/farmer/products')->assertInertia(fn (Assert $p) => $p
            ->where('products', fn ($rows) => collect($rows)->firstWhere('name', 'Tomato')['low'] && ! collect($rows)->firstWhere('name', 'Corn')['low'])
            ->where('notifications.all', fn ($all) => collect($all)->contains(fn ($n) => str_contains($n['text'], 'Running low: Tomato'))));
    }

    public function test_courier_is_rated_once_and_only_after_receipt(): void
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $courier = User::factory()->create(['role' => 'courier']);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 1, 'total' => 50, 'address' => 'x', 'phone' => '1', 'status' => 'shipped',
            'payment_method' => 'cod', 'payment_status' => 'unpaid']);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 50, 'commission' => 2.5, 'net' => 47.5, 'mode' => 'collect',
            'status' => 'commission_due', 'fulfillment_status' => 'shipped', 'courier_id' => $courier->id]);

        $this->actingAs($buyer)->post("/payouts/{$payout->id}/courier-rating", ['rating' => 5])->assertStatus(422); // not received yet

        $payout->update(['received_at' => now()]);
        $this->actingAs(User::factory()->create())->post("/payouts/{$payout->id}/courier-rating", ['rating' => 1])->assertForbidden();
        $this->actingAs($buyer)->post("/payouts/{$payout->id}/courier-rating", ['rating' => 4])->assertRedirect();
        $this->actingAs($buyer)->post("/payouts/{$payout->id}/courier-rating", ['rating' => 1])->assertRedirect();

        $this->assertSame(1, DB::table('courier_ratings')->count());
        $this->assertSame(4, (int) DB::table('courier_ratings')->value('rating'));
    }

    public function test_messages_open_with_the_newest_50_and_load_earlier(): void
    {
        $me = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        for ($i = 1; $i <= 60; $i++) {
            DB::table('messages')->insert(['sender_id' => $i % 2 ? $me->id : $farmer->id, 'recipient_id' => $i % 2 ? $farmer->id : $me->id, 'body' => "m{$i}", 'created_at' => now(), 'updated_at' => now()]);
        }

        $this->actingAs($me)->get('/messages')->assertInertia(fn (Assert $p) => $p->where('active', $farmer->id)->where('earlier', 50)
            ->has('threads.0.messages', 50)->where('threads.0.messages.49.text', 'm60'));
        $this->actingAs($me)->get("/messages?with={$farmer->id}&earlier=100")->assertInertia(fn (Assert $p) => $p->where('earlier', null)
            ->has('threads.0.messages', 60)->where('threads.0.messages.0.text', 'm1'));
    }
}

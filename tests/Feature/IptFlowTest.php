<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Order;
use App\Models\Product;
use App\Models\Report;
use App\Models\User;
use App\Support\Delivery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** The flows from the IPT flow doc: held payments, seller reject, delivery rules, reports. */
class IptFlowTest extends TestCase
{
    use RefreshDatabase;

    private function paid(string $fulfillment = 'pending'): array
    {
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Tomato', 'price' => 50, 'unit' => 'kg', 'stock' => 8]);
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending',
            'payment_method' => 'online', 'payment_status' => 'awaiting_payment']);
        $order->items()->create(['product_id' => $product->id, 'seller_id' => $farmer->id, 'name' => 'Tomato', 'unit' => 'kg', 'quantity' => 2, 'base_qty' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
        $payout = $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'awaiting_payment']);
        $this->actingAs($buyer)->post('/pay/sandbox', ['orders' => [$order->id], 'channel' => 'gcash', 'result' => 'paid']);
        $payout->update(['fulfillment_status' => $fulfillment]);

        return [$buyer, $farmer, $order, $payout->fresh(), $product];
    }

    public function test_open_report_keeps_money_held_until_admin_decides(): void
    {
        [$buyer, , $order, $payout] = $this->paid('shipped');
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $payout->seller_id, 'reason' => 'damaged', 'details' => 'Half of the tomatoes were crushed']);
        $this->actingAs($buyer)->post("/orders/{$order->id}/received");
        $this->assertSame('holding', $payout->fresh()->status, 'receipt does not release money under an open report');

        $d = \App\Models\Dispute::first();
        $this->actingAs($admin)->post("/admin/disputes/{$d->id}/resolve", ['outcome' => 'refund', 'note' => 'Photos confirm damage']);
        $this->assertSame('refunded', $payout->fresh()->status);
        $this->assertSame('refunded', $order->fresh()->payment_status);
    }

    public function test_seller_can_reject_a_new_order_which_refunds_and_restocks(): void
    {
        [$buyer, $farmer, $order, $payout, $product] = $this->paid('pending');

        $this->actingAs($buyer)->patch("/farmer/orders/{$payout->id}/reject", ['reason' => 'x'])->assertForbidden();
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/reject", ['reason' => ''])->assertSessionHasErrors('reason');
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/reject", ['reason' => 'Harvest failed'])->assertRedirect();

        $this->assertSame('refunded', $payout->fresh()->status);
        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame(10.0, (float) $product->fresh()->stock);
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/reject", ['reason' => 'again'])->assertStatus(422);
    }

    public function test_cannot_reject_after_accepting(): void
    {
        [, $farmer, , $payout] = $this->paid('confirmed');

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/reject", ['reason' => 'Changed my mind'])->assertStatus(422);
    }

    public function test_delivery_distance_math_and_rules(): void
    {
        $this->assertEqualsWithDelta(0, Delivery::km(14.6, 121.0, 14.6, 121.0), 0.001);
        $this->assertEqualsWithDelta(111.2, Delivery::km(14.0, 121.0, 15.0, 121.0), 0.5); // 1 degree of latitude

        // unsaved User models, the same type checkout passes in
        $near = (new User)->forceFill(['id' => 1, 'name' => 'Near Farm', 'pickup_lat' => 14.60, 'pickup_lng' => 121.00]);
        $far = (new User)->forceFill(['id' => 2, 'name' => 'Far Farm', 'pickup_lat' => 16.40, 'pickup_lng' => 120.60]);
        $unpinned = (new User)->forceFill(['id' => 3, 'name' => 'New Farm', 'pickup_lat' => null, 'pickup_lng' => null]);

        $this->assertNull(Delivery::blocker([1 => 20], 14.65, 121.05, [$near]));
        $this->assertStringContainsString('at least', Delivery::blocker([1 => 5], 14.65, 121.05, [$near]));
        $this->assertStringContainsString('Pin your location', Delivery::blocker([1 => 20], null, null, [$near]));
        $this->assertStringContainsString('Far Farm', Delivery::blocker([1 => 20, 2 => 20], 14.65, 121.05, [$near, $far]));
        $this->assertStringContainsString('New Farm', Delivery::blocker([3 => 20], 14.65, 121.05, [$unpinned]));
        $this->assertNull(Delivery::blocker([2 => 100], 14.65, 121.05, [$far])); // far is fine when the order is heavy enough
        $this->assertSame(20.0, Delivery::needKg(['min_kg' => 10, 'max_km' => 50], 80));
    }

    public function test_checkout_enforces_delivery_rules(): void
    {
        DB::table('settings')->insert([['key' => 'min_kg', 'value' => '3'], ['key' => 'max_km', 'value' => '20']]);

        $farmer = User::factory()->create(['role' => 'farmer']);
        $farmer->forceFill(['pickup_lat' => 14.60, 'pickup_lng' => 121.00])->save();
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Rice', 'price' => 50, 'unit' => 'kg', 'stock' => 100]);
        $buyer = User::factory()->create();
        CartItem::create(['user_id' => $buyer->id, 'product_id' => $product->id, 'unit' => 'kg', 'quantity' => 5]);

        $order = ['fulfillment' => 'delivery', 'address' => 'Somewhere', 'phone' => '09171234567', 'payment_method' => 'cod'];
        $this->actingAs($buyer)->post('/checkout', $order + ['lat' => 16.40, 'lng' => 120.60])->assertSessionHasErrors('delivery'); // ~200 km away
        $this->actingAs($buyer)->post('/checkout', $order)->assertSessionHasErrors('delivery'); // no pin
        $this->actingAs($buyer)->post('/checkout', $order + ['lat' => 14.65, 'lng' => 121.05])->assertSessionHasNoErrors();
        $this->assertSame(1, Order::count());
    }

    public function test_seller_sets_own_rules_and_only_uses_own_or_shared_couriers(): void
    {
        $seller = User::factory()->create(['role' => 'farmer']);
        $other = User::factory()->create(['role' => 'farmer']);

        $this->actingAs($seller)->post('/farmer/delivery', ['min_kg' => 4, 'max_km' => 15])->assertSessionHasNoErrors();
        $this->assertSame(['min_kg' => 4.0, 'max_km' => 15.0], array_intersect_key(Delivery::rules($seller->fresh()), ['min_kg' => 0, 'max_km' => 0]));

        $this->actingAs($seller)->post('/farmer/couriers', ['name' => 'Rider', 'email' => 'rider@example.com', 'phone' => '09171234567', 'password' => 'secret-pass-123'])
            ->assertSessionHasNoErrors();
        $this->assertDatabaseHas('users', ['email' => 'rider@example.com', 'role' => 'courier', 'courier_seller_id' => $seller->id]);

        $this->actingAs($other)->get('/farmer/orders')->assertInertia(fn ($page) => $page->has('couriers', 0));
        $this->actingAs(User::factory()->create())->post('/farmer/couriers', [])->assertForbidden();
    }

    public function test_reports_let_admin_hide_a_listing_and_suspend_a_user(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $seller = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $seller->id, 'name' => 'Mango', 'price' => 80, 'unit' => 'kg', 'stock' => 5]);
        $buyer = User::factory()->create();

        $this->actingAs($buyer)->post('/reports', ['product_id' => $product->id, 'user_id' => $buyer->id, 'reason' => 'fake'])->assertRedirect();
        $report = Report::firstOrFail();
        $this->assertSame($seller->id, $report->user_id, 'a listing report targets the real owner, not what the form sent');
        $this->actingAs($seller)->post('/reports', ['user_id' => $seller->id, 'reason' => 'other'])->assertStatus(422);

        $this->actingAs($buyer)->get('/admin/reports')->assertForbidden();
        $this->actingAs($admin)->post("/admin/reports/{$report->id}", ['action' => 'hide', 'note' => 'Fake photos'])->assertRedirect();
        $this->assertSame('removed', $product->fresh()->status);
        $this->actingAs($seller)->patch("/farmer/products/{$product->id}/toggle")->assertStatus(422);
        $this->actingAs($buyer)->get("/products/{$product->id}")->assertNotFound();

        $this->actingAs($buyer)->post('/reports', ['user_id' => $seller->id, 'reason' => 'scam']);
        $second = Report::where('status', 'open')->firstOrFail();
        $this->actingAs($admin)->post("/admin/reports/{$second->id}", ['action' => 'suspend'])->assertRedirect();
        $this->assertNotNull($seller->fresh()->suspended_at);

        $this->actingAs($seller->fresh())->get('/dashboard')->assertRedirect('/login');
        auth()->logout();
        $this->post('/login', ['email' => $seller->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_eggs_need_a_size_that_shows_in_the_name(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer', 'pickup_address' => 'Farm gate', 'pickup_lat' => 14.65, 'pickup_lng' => 121.05]);
        $eggs = ['name' => 'Farm Eggs', 'category' => 'Eggs', 'unit' => 'piece', 'kg_per_base' => 0.058, 'unit_options' => ['tray' => 30], 'price' => 9, 'stock' => 300];

        $this->actingAs($farmer)->post('/farmer/products', $eggs)->assertSessionHasErrors('size');
        $this->actingAs($farmer)->post('/farmer/products', $eggs + ['size' => 'Jumbo'])->assertSessionHasErrors('size');
        // pieces are whole and never negative
        $this->actingAs($farmer)->post('/farmer/products', ['stock' => 2.5, 'size' => 'Large'] + $eggs)->assertSessionHasErrors('stock');
        $this->actingAs($farmer)->post('/farmer/products', ['stock' => -1, 'price' => -1, 'size' => 'Large'] + $eggs)->assertSessionHasErrors(['stock', 'price']);
        $this->actingAs($farmer)->post('/farmer/products', ['stock' => 'abc', 'size' => 'Large'] + $eggs)->assertSessionHasErrors('stock');
        $this->actingAs($farmer)->post('/farmer/products', $eggs + ['size' => 'Large'])->assertSessionHasNoErrors();
        $this->actingAs($farmer)->post('/farmer/products', ['name' => 'Extra Large brown eggs'] + $eggs + ['size' => 'Extra Large'])->assertSessionHasNoErrors();
        $this->actingAs($farmer)->post('/farmer/products', ['name' => 'Rice', 'category' => 'Rice and Grains', 'unit' => 'kg', 'kg_per_base' => 1, 'unit_options' => ['sack' => 25], 'price' => 50, 'stock' => 10, 'size' => 'Large'])->assertSessionHasNoErrors();

        $this->assertSame(['Farm Eggs (Large)', 'Extra Large brown eggs', 'Rice'], Product::orderBy('id')->pluck('name')->all());
        $this->assertSame(['Large', 'Extra Large', null], Product::orderBy('id')->pluck('size')->all());
    }

    public function test_seller_can_edit_only_their_own_listing(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer', 'pickup_address' => 'Farm gate', 'pickup_lat' => 14.65, 'pickup_lng' => 121.05]);
        $eggs = ['name' => 'Farm Eggs', 'category' => 'Eggs', 'unit' => 'piece', 'kg_per_base' => 0.058, 'unit_options' => ['tray' => 30], 'price' => 9, 'stock' => 300, 'size' => 'Large'];
        $this->actingAs($farmer)->post('/farmer/products', $eggs);
        $p = Product::firstOrFail();

        $this->actingAs($farmer)->get("/farmer/products/{$p->id}/edit")->assertOk()->assertInertia(fn ($page) => $page->where('product.name', 'Farm Eggs'));
        $this->actingAs($farmer)->put("/farmer/products/{$p->id}", ['size' => 'Small', 'price' => 8, 'stock' => 120] + $eggs)->assertRedirect('/farmer/products');

        $p->refresh();
        $this->assertSame('Farm Eggs (Small)', $p->name, 'changing size does not stack "(Large) (Small)"');
        $this->assertSame(8.0, (float) $p->price);
        $this->assertSame(120.0, (float) $p->stock);

        $this->actingAs(User::factory()->create(['role' => 'farmer']))->put("/farmer/products/{$p->id}", $eggs)->assertForbidden();
        $p->update(['status' => 'removed']);
        $this->actingAs($farmer)->put("/farmer/products/{$p->id}", $eggs)->assertStatus(422);
    }

    public function test_pre_order_can_ship_before_its_harvest_date(): void
    {
        [, $farmer, , $payout, $product] = $this->paid('confirmed');
        $product->update(['harvest_date' => now('Asia/Manila')->addDays(3)->toDateString()]);
        $this->assertNotNull($payout->fresh()->waitingForHarvest());

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status")->assertRedirect();
        $this->assertSame('shipped', $payout->fresh()->fulfillment_status);
    }

    public function test_courier_delivers_and_buyer_confirmation_still_releases_money(): void
    {
        [$buyer, $farmer, $order, $payout] = $this->paid('confirmed');
        $order->update(['fulfillment' => 'delivery']);
        $courier = User::factory()->create(['role' => 'courier']);

        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $buyer->id])->assertSessionHasErrors('courier_id'); // not a courier
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $courier->id])->assertRedirect();
        $this->assertSame($courier->id, $payout->fresh()->courier_id);

        $this->actingAs($courier)->get('/courier')->assertOk()->assertInertia(fn ($p) => $p->has('toDeliver', 1));
        $this->actingAs($courier)->get('/dashboard')->assertRedirect('/courier');
        $this->actingAs(User::factory()->create(['role' => 'courier']))->post("/courier/{$payout->id}/delivered")->assertForbidden();
        $this->actingAs($courier)->post("/courier/{$payout->id}/delivered", ['note' => 'Left with the guard'])->assertRedirect();

        $this->assertNotNull($payout->fresh()->delivered_at);
        $this->assertSame('holding', $payout->fresh()->status, 'the courier does not release money; the buyer does');
        $this->actingAs($buyer)->post("/orders/{$order->id}/received");
        $this->assertSame('released', $payout->fresh()->status);
    }

    public function test_failed_delivery_refunds_the_buyer_and_restocks(): void
    {
        [, $farmer, $order, $payout, $product] = $this->paid('confirmed');
        $order->update(['fulfillment' => 'delivery']);
        $courier = User::factory()->create(['role' => 'courier']);
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $courier->id]);

        $this->actingAs($courier)->post("/courier/{$payout->id}/failed", ['reason' => ''])->assertSessionHasErrors('reason');
        $this->actingAs($courier)->post("/courier/{$payout->id}/failed", ['reason' => 'Nobody at the address'])->assertRedirect();

        $this->assertSame('refunded', $payout->fresh()->status);
        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame(10.0, (float) $product->fresh()->stock);
        $this->assertTrue(\App\Models\BillingLog::where('event', 'delivery_failed')->exists());
        $this->assertFalse(\App\Models\BillingLog::where('event', 'seller_rejected')->exists(), 'a courier failure is not logged as the seller rejecting');
    }

    public function test_seller_can_swap_a_stuck_courier_and_the_courier_cannot_delete_mid_delivery(): void
    {
        [, $farmer, $order, $payout] = $this->paid('confirmed');
        $order->update(['fulfillment' => 'delivery']);
        $first = User::factory()->create(['role' => 'courier']);
        $second = User::factory()->create(['role' => 'courier']);
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/status", ['courier_id' => $first->id]);

        $this->actingAs($first)->delete('/settings/profile', ['password' => 'password'])->assertSessionHasErrors('password');
        $this->assertNotNull($first->fresh());

        $first->forceFill(['suspended_at' => now()])->save();
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/courier", ['courier_id' => $first->id])->assertSessionHasErrors('courier_id'); // suspended
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/courier", ['courier_id' => $second->id])->assertRedirect();
        $this->assertSame($second->id, $payout->fresh()->courier_id);

        $this->actingAs($second)->post("/courier/{$payout->id}/delivered", ['note' => 'Left with the guard']);
        $this->actingAs($farmer)->patch("/farmer/orders/{$payout->id}/courier", ['courier_id' => null])->assertStatus(422); // already delivered
        $this->actingAs($farmer)->get('/farmer/orders')->assertInertia(fn ($p) => $p->where('orders.0.courier.note', 'Left with the guard'));
    }

    public function test_account_with_open_order_cannot_be_deleted_and_history_survives(): void
    {
        [$buyer, , $order, $payout] = $this->paid('shipped');

        $this->actingAs($buyer)->delete('/settings/profile', ['password' => 'password'])->assertSessionHasErrors('password');
        $this->assertNotNull($buyer->fresh());

        $this->actingAs($buyer)->post("/orders/{$order->id}/received");

        // an open report blocks both sides, and Settings lists it
        $dispute = \App\Models\Dispute::create(['order_id' => $order->id, 'payout_id' => $payout->id, 'buyer_id' => $buyer->id, 'seller_id' => $payout->seller_id, 'reason' => 'wrong_item', 'details' => 'Not what I ordered at all']);
        $this->assertNotEmpty(\App\Support\Accounts::blockers($buyer));
        $this->assertNotEmpty(\App\Support\Accounts::blockers(User::find($payout->seller_id)));
        $this->actingAs($buyer)->get('/settings/profile')->assertInertia(fn ($p) => $p->where('deleteBlockers.0.text', '1 report you opened is still open'));
        $this->actingAs($buyer)->delete('/settings/profile', ['password' => 'password'])->assertSessionHasErrors('password');

        $dispute->update(['status' => 'rejected']);
        $this->actingAs($buyer)->delete('/settings/profile', ['password' => 'password'])->assertRedirect('/');

        $this->assertSame('Deleted user', $buyer->fresh()->name, 'anonymized, not deleted');
        $this->assertSame(1, Order::count());
        $this->assertSame('released', $payout->fresh()->status, 'the seller keeps their payout record');
    }

    public function test_report_window_counts_from_shipping_not_ordering(): void
    {
        [$buyer, , $order, $payout] = $this->paid('shipped');
        $order->forceFill(['created_at' => now()->subDays(40)])->save(); // pre-order placed 40 days ago
        $payout->update(['shipped_at' => now()->subDays(2)]);

        $this->actingAs($buyer)->post("/orders/{$order->id}/dispute", ['seller_id' => $payout->seller_id, 'reason' => 'damaged', 'details' => 'Arrived rotten after harvest'])->assertRedirect();
        $this->assertSame(1, \App\Models\Dispute::count());

        $payout->update(['shipped_at' => now()->subDays(20)]);
        $this->assertFalse($payout->fresh()->reportWindowOpen());
    }

    public function test_multi_seller_order_completes_after_one_seller_rejects(): void
    {
        [, $farmerA, $order, $a] = $this->paid('pending');
        $farmerB = User::factory()->create(['role' => 'farmer']);
        $b = $order->payouts()->create(['seller_id' => $farmerB->id, 'gross' => 50, 'commission' => 2.5, 'net' => 47.5, 'mode' => 'release', 'status' => 'holding']);

        $this->actingAs($farmerA)->patch("/farmer/orders/{$a->id}/reject", ['reason' => 'Out of stock'])->assertRedirect();
        $this->actingAs($farmerB)->patch("/farmer/orders/{$b->id}/status");
        $this->actingAs($farmerB)->patch("/farmer/orders/{$b->id}/status");

        $this->assertSame('shipped', $order->fresh()->status, 'the refunded seller no longer holds the order back');
    }

    public function test_expire_job_refunds_ignored_orders_and_confirms_old_deliveries(): void
    {
        [, , , $ignored, $product] = $this->paid('pending');
        $ignored->forceFill(['created_at' => now()->subDays(4)])->save();
        [, , , $shipped] = $this->paid('shipped');
        $shipped->update(['shipped_at' => now()->subDays(8)]);
        [, , , $fresh] = $this->paid('pending');

        $this->artisan('orders:expire')->assertSuccessful();

        $this->assertSame('refunded', $ignored->fresh()->status);
        $this->assertSame(10.0, (float) $product->fresh()->stock);
        $this->assertSame('released', $shipped->fresh()->status);
        $this->assertSame('holding', $fresh->fresh()->status, 'new orders are left alone');
    }

    public function test_suspending_a_seller_hides_listings_and_refunds_unaccepted_orders(): void
    {
        [, $farmer, , $payout, $product] = $this->paid('pending');
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->post("/admin/users/{$farmer->id}/suspend")->assertRedirect();

        $this->assertSame('hidden', $product->fresh()->status);
        $this->assertSame('refunded', $payout->fresh()->status);
    }

    public function test_hidden_listing_in_cart_cannot_be_checked_out_and_pin_is_saved(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);
        $farmer->forceFill(['pickup_lat' => 14.60, 'pickup_lng' => 121.00])->save();
        $product = Product::create(['user_id' => $farmer->id, 'name' => 'Rice', 'price' => 50, 'unit' => 'kg', 'stock' => 100]);
        $buyer = User::factory()->create();
        CartItem::create(['user_id' => $buyer->id, 'product_id' => $product->id, 'unit' => 'kg', 'quantity' => 12]);
        $order = ['fulfillment' => 'delivery', 'address' => 'Near the farm', 'phone' => '09171234567', 'payment_method' => 'cod', 'lat' => 14.65, 'lng' => 121.05];

        $product->update(['status' => 'hidden']);
        $this->actingAs($buyer)->post('/checkout', $order)->assertSessionHasErrors('delivery');

        $product->update(['status' => 'active']);
        $this->actingAs($buyer)->post('/checkout', $order)->assertSessionHasNoErrors();
        $this->assertEquals(14.65, (float) Order::first()->lat);
    }

    public function test_seller_needs_a_pickup_pin_before_selling(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);

        $this->actingAs($farmer)->get('/farmer/products/create')->assertRedirect('/farmer?pickup=required');
        $this->actingAs($farmer)->post('/farmer/products', ['name' => 'Rice', 'category' => 'Rice and Grains', 'unit' => 'kg', 'kg_per_base' => 1, 'unit_options' => ['kg' => 1], 'price' => 50, 'stock' => 10])->assertRedirect('/farmer?pickup=required');
        $this->assertSame(0, Product::count());
        $this->actingAs($farmer)->post('/farmer/pickup', ['pickup_address' => 'Farm gate'])->assertSessionHasErrors('pickup_lat');
    }

    public function test_revoked_seller_is_only_a_buyer(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $seller = User::factory()->create(['role' => 'farmer', 'seller_status' => 'approved']);
        \App\Models\SellerApplication::create(['user_id' => $seller->id, 'full_name' => 'A', 'phone' => '09171234567', 'farm_name' => 'Farm', 'farm_address' => 'x',
            'crops' => 'Fruits', 'id_type' => 'National ID', 'id_photo_path' => 'x.jpg', 'status' => 'approved', 'reviewed_at' => now()]);

        $this->actingAs($admin)->post("/admin/users/{$seller->id}/revoke");

        $this->actingAs($seller->fresh())->get('/dashboard')->assertInertia(fn ($page) => $page->where('sellerStatus', null));
        $this->actingAs($seller->fresh())->get('/farmer')->assertForbidden();
    }
}

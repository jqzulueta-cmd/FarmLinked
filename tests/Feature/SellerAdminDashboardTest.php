<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\SellerApplication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SellerAdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_seller_dashboard_lists_only_new_paid_orders_and_this_months_earnings(): void
    {
        $seller = User::factory()->create(['role' => 'farmer']);
        $product = Product::create(['user_id' => $seller->id, 'name' => 'Corn', 'price' => 50, 'unit' => 'kg', 'stock' => 100]);
        $new = Order::create(['user_id' => User::factory()->create(['name' => 'Maria'])->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'pending']);
        $new->items()->create(['product_id' => $product->id, 'seller_id' => $seller->id, 'name' => 'Corn', 'unit' => 'kg', 'quantity' => 2, 'kg' => 2, 'unit_price' => 50, 'subtotal' => 100]);
        $new->payouts()->create(['seller_id' => $seller->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'holding', 'fulfillment_status' => 'pending']);
        // already accepted, and not yet paid: neither needs an answer
        $done = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 1, 'total' => 200, 'address' => 'x', 'phone' => '1', 'status' => 'pending']);
        $done->payouts()->create(['seller_id' => $seller->id, 'gross' => 200, 'commission' => 10, 'net' => 190, 'mode' => 'release', 'status' => 'released', 'fulfillment_status' => 'confirmed']);
        $unpaid = Order::create(['user_id' => User::factory()->create()->id, 'total_kg' => 1, 'total' => 50, 'address' => 'x', 'phone' => '1', 'status' => 'pending']);
        $unpaid->payouts()->create(['seller_id' => $seller->id, 'gross' => 50, 'commission' => 2.5, 'net' => 47.5, 'mode' => 'release', 'status' => 'awaiting_payment', 'fulfillment_status' => 'pending']);

        $this->actingAs($seller)->get('/farmer')->assertInertia(fn ($p) => $p
            ->where('stats.waiting', 1)
            ->has('waiting', 1)
            ->where('waiting.0.buyer', 'Maria')
            ->where('waiting.0.items', 'Corn 2 kg')
            ->has('months', 6)
            ->where('months.5.net', 190)); // only the released sale counts, after the fee
    }

    public function test_admin_attention_lists_pending_applications(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $applicant = User::factory()->create(['name' => 'Juan']);
        SellerApplication::create(['user_id' => $applicant->id, 'full_name' => 'Juan D', 'phone' => '1', 'farm_name' => 'F', 'farm_address' => 'A', 'crops' => 'corn', 'id_type' => 'national_id', 'id_photo_path' => 'x.jpg', 'farm_photo_path' => 'y.jpg', 'status' => 'pending']);

        $this->actingAs($admin)->get('/admin')->assertInertia(fn ($p) => $p
            ->where('attention.0.who', 'Juan')
            ->where('attention.0.what', 'Seller application')
            ->where('adminCounts.applications', 1)
            ->where('adminCounts.disputes', 0));

        // only admins get the sidebar counts
        $this->actingAs($applicant)->get('/dashboard')->assertInertia(fn ($p) => $p->where('adminCounts', null));
    }
}

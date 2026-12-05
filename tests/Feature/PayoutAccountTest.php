<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PayoutAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_seller_saves_gcash_stored_encrypted_and_shown_masked(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);

        $this->actingAs($farmer)->put('/farmer/payout-account', ['payout_method' => 'gcash', 'payout_name' => 'Rosa Cruz', 'payout_bank' => 'ignored', 'payout_number' => '0917 123 4567'])
            ->assertSessionHasNoErrors();

        $farmer->refresh();
        $this->assertSame('09171234567', $farmer->payout_number);
        $this->assertNull($farmer->payout_bank);
        $this->assertStringNotContainsString('4567', (string) DB::table('users')->where('id', $farmer->id)->value('payout_number'), 'stored encrypted');

        $this->actingAs($farmer)->get('/farmer/earnings')->assertInertia(fn (Assert $p) => $p
            ->where('payout', ['method' => 'GCash', 'name' => 'Rosa Cruz', 'number' => '0917 ••• 4567'])
            ->missing('auth.user.payout_number')
            ->missing('auth.user.payout_name'));
    }

    public function test_bad_numbers_and_missing_bank_are_rejected(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);

        $this->actingAs($farmer)->put('/farmer/payout-account', ['payout_method' => 'gcash', 'payout_name' => 'Rosa', 'payout_number' => '12345'])->assertSessionHasErrors('payout_number');
        $this->actingAs($farmer)->put('/farmer/payout-account', ['payout_method' => 'bank', 'payout_name' => 'Rosa', 'payout_number' => '001234567890'])->assertSessionHasErrors('payout_bank');
        $this->actingAs($farmer)->put('/farmer/payout-account', ['payout_method' => 'paypal', 'payout_name' => 'Rosa', 'payout_number' => '09171234567'])->assertSessionHasErrors('payout_method');
        $this->assertNull($farmer->fresh()->payout_method);
    }

    public function test_only_sellers_can_set_one(): void
    {
        $buyer = User::factory()->create();

        $this->actingAs($buyer)->put('/farmer/payout-account', ['payout_method' => 'gcash', 'payout_name' => 'X', 'payout_number' => '09171234567'])->assertForbidden();
    }

    public function test_admin_sees_the_whole_account_on_online_orders(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);
        $farmer->forceFill(['payout_method' => 'bank', 'payout_bank' => 'BDO', 'payout_name' => 'Rosa Cruz', 'payout_number' => '001234567890'])->save();
        $buyer = User::factory()->create();
        $order = Order::create(['user_id' => $buyer->id, 'total_kg' => 2, 'total' => 100, 'address' => 'x', 'phone' => '1', 'status' => 'processing', 'payment_method' => 'online', 'payment_status' => 'paid']);
        $order->payouts()->create(['seller_id' => $farmer->id, 'gross' => 100, 'commission' => 5, 'net' => 95, 'mode' => 'release', 'status' => 'holding']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->get('/admin/payments')->assertInertia(fn (Assert $p) => $p
            ->where('pending.0.payout_account', ['method' => 'BDO', 'name' => 'Rosa Cruz', 'number' => '001234567890']));
    }
}

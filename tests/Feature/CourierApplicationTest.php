<?php

namespace Tests\Feature;

use App\Models\CourierApplication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CourierApplicationTest extends TestCase
{
    use RefreshDatabase;

    // a real 1x1 PNG: the GD extension (for fake()->image) is not always installed
    private function png(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='));
    }

    private function form(array $over = []): array
    {
        return $over + [
            'full_name' => 'Juan Dela Cruz', 'phone' => '09171234567', 'vehicle' => 'Motorcycle', 'plate' => 'abc 1234',
            'area' => 'Dasmarinas, Cavite', 'id_type' => 'National ID',
            'id_photo' => $this->png('id.png'), 'license_photo' => $this->png('lic.png'),
            'agree' => '1', 'consent_id' => '1',
        ];
    }

    public function test_buyer_applies_and_admin_approval_makes_a_shared_courier(): void
    {
        Storage::fake('local');
        $buyer = User::factory()->create(['role' => 'buyer']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($buyer)->get('/deliver/apply')->assertOk();
        $this->actingAs($buyer)->post('/deliver/apply', $this->form(['license_photo' => null]))->assertSessionHasErrors('license_photo');
        $this->actingAs($buyer)->post('/deliver/apply', $this->form())->assertRedirect('/deliver/apply');

        $app = CourierApplication::sole();
        $this->assertSame('ABC 1234', $app->plate);
        $this->actingAs($buyer)->get('/dashboard')->assertInertia(fn ($p) => $p->where('courierStatus', 'pending'));
        // one role per account: no seller application while this one waits
        $this->actingAs($buyer)->post('/sell/apply', [])->assertSessionHasErrors('full_name');

        $this->actingAs($admin)->get('/admin')->assertInertia(fn ($p) => $p->where('adminCounts.couriers', 1));
        $this->actingAs($admin)->get("/admin/courier-applications/{$app->id}/file/id")->assertOk();
        $this->actingAs($buyer)->get("/admin/courier-applications/{$app->id}/file/id")->assertForbidden();
        $this->actingAs($admin)->post("/admin/courier-applications/{$app->id}/approve")->assertRedirect();

        $buyer->refresh();
        $this->assertSame('courier', $buyer->role);
        $this->assertNull($buyer->courier_seller_id);
        $this->actingAs($buyer)->get('/dashboard')->assertRedirect('/courier');
    }

    public function test_bicycle_needs_no_plate_or_license_and_sellers_cannot_apply(): void
    {
        Storage::fake('local');
        $buyer = User::factory()->create(['role' => 'buyer']);
        $this->actingAs($buyer)->post('/deliver/apply', $this->form(['vehicle' => 'Bicycle', 'plate' => '', 'license_photo' => null]))->assertSessionHasNoErrors();
        $this->assertNull(CourierApplication::sole()->license_photo_path);

        $seller = User::factory()->create(['role' => 'farmer']);
        $this->actingAs($seller)->get('/deliver/apply')->assertRedirect('/dashboard');
        $this->actingAs($seller)->post('/deliver/apply', $this->form())->assertForbidden();
    }
}

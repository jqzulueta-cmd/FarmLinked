<?php

namespace Tests\Feature;

use App\Support\Uploads;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UploadsTest extends TestCase
{
    use RefreshDatabase;

    public function test_upload_survives_a_wiped_disk_and_delete_removes_it(): void
    {
        Storage::fake('public');
        $path = Uploads::store(UploadedFile::fake()->createWithContent('farm.jpg', random_bytes(200_000)), 'products', 'public');
        $bytes = Storage::disk('public')->get($path);

        Storage::disk('public')->delete($path); // what a redeploy does
        $this->assertSame(1, Uploads::restore());
        $this->assertSame($bytes, Storage::disk('public')->get($path));
        $this->assertSame(0, Uploads::restore()); // already on disk: nothing to do

        Uploads::delete('public', $path);
        Storage::disk('public')->assertMissing($path);
        $this->assertDatabaseCount('uploads', 0);
        $this->assertNull(Uploads::store(null, 'products', 'public'));
    }
}

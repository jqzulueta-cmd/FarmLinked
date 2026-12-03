<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ChatPhotoTest extends TestCase
{
    use RefreshDatabase;

    public function test_photo_is_sent_and_only_the_two_people_can_open_it(): void
    {
        Storage::fake('local');
        $buyer = User::factory()->create();
        $farmer = User::factory()->create(['role' => 'farmer']);

        // a real 1x1 PNG (fake()->image() needs the GD extension, which XAMPP may lack)
        $png = UploadedFile::fake()->createWithContent('sack.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='));
        $this->actingAs($buyer)->post('/messages', ['to' => $farmer->id, 'photo' => $png])->assertRedirect();
        $this->actingAs($buyer)->post('/messages', ['to' => $farmer->id, 'photo' => UploadedFile::fake()->create('virus.exe', 10)])->assertSessionHasErrors('photo');
        $this->actingAs($buyer)->post('/messages', ['to' => $farmer->id])->assertSessionHasErrors('body'); // nothing to send

        $id = DB::table('messages')->value('id');
        $this->actingAs($farmer)->get('/messages')->assertInertia(fn (Assert $p) => $p->where('threads.0.messages.0.photo', "/messages/{$id}/photo"));
        $this->actingAs($farmer)->get("/messages/{$id}/photo")->assertOk();
        $this->actingAs(User::factory()->create(['role' => 'admin']))->get("/messages/{$id}/photo")->assertNotFound(); // private chat
        $this->actingAs(User::factory()->create())->get("/messages/{$id}/photo")->assertNotFound();
    }
}

<?php

namespace Tests\Feature;

use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class BrevoMailTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['mail.mailers.brevo.key' => 'test-key', 'mail.from' => ['address' => 'farmlinked@example.com', 'name' => 'FarmLinked']]);
    }

    public function test_mail_goes_to_the_brevo_api(): void
    {
        Http::fake(['api.brevo.com/*' => Http::response(['messageId' => 'abc'], 201)]);

        Mail::mailer('brevo')->raw('Your order shipped.', fn ($m) => $m->to('buyer@example.com', 'Juan')->subject('Order FL-00001'));

        Http::assertSent(fn ($r) => $r->url() === 'https://api.brevo.com/v3/smtp/email'
            && $r->header('api-key') === ['test-key']
            && $r['sender'] === ['email' => 'farmlinked@example.com', 'name' => 'FarmLinked']
            && $r['to'] === [['email' => 'buyer@example.com', 'name' => 'Juan']]
            && $r['subject'] === 'Order FL-00001'
            && $r['textContent'] === 'Your order shipped.'
            && ! isset($r['cc']));
    }

    public function test_a_rejected_send_is_an_error_not_silence(): void
    {
        Http::fake(['api.brevo.com/*' => Http::response(['message' => 'Key not found'], 401)]);

        $this->expectException(RequestException::class);
        Mail::mailer('brevo')->raw('x', fn ($m) => $m->to('buyer@example.com')->subject('x'));
    }
}

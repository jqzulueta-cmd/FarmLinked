<?php

namespace Tests\Feature;

use App\Support\Platform;
use Tests\TestCase;

class PaymentsDemoTest extends TestCase
{
    public function test_fake_payment_is_off_in_production_unless_demo_mode_is_on(): void
    {
        $this->app['env'] = 'production';

        config(['services.payments.demo' => false]);
        $this->assertFalse(Platform::onlinePayments());

        config(['services.payments.demo' => true]);
        $this->assertTrue(Platform::onlinePayments());
    }
}

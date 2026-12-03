<?php

namespace Tests\Feature;

use Tests\TestCase;

class CronTest extends TestCase
{
    public function test_cron_runs_only_with_the_right_token(): void
    {
        config(['services.cron.token' => null]);
        $this->get('/cron/anything')->assertNotFound(); // unset token: the route is off

        config(['services.cron.token' => str_repeat('a', 40)]);
        $this->get('/cron/'.str_repeat('b', 40))->assertNotFound();
        $this->get('/cron/'.str_repeat('a', 40))->assertOk()->assertSee('ok');
    }
}

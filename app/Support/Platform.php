<?php

namespace App\Support;

class Platform
{
    // FarmLinked keeps this share of every sale (0.05 = 5%). Change it here.
    public const COMMISSION_RATE = 0.05;

    // Online payment is a MOCK (it marks orders paid with no gateway), so it only works locally.
    // shortcut: replace with a real gateway (PayMongo/GCash) and drop this check before going live.
    public static function onlinePayments(): bool
    {
        // also needs a localhost address, so a copy put online by mistake with APP_ENV=local still cannot take free orders
        return app()->environment('local', 'testing') && in_array(request()->getHost(), ['127.0.0.1', 'localhost', '::1'], true);
    }

}
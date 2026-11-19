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
        return app()->environment('local', 'testing');
    }

    // Where buyers send online payments. REPLACE with your real accounts.
    public const PAY_TO = [
        'GCash' => '09XX XXX XXXX (FarmLinked)',
        'Bank transfer' => 'BANK NAME 0000 0000 0000 (FarmLinked)',
    ];
}
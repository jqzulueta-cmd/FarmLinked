<?php

namespace App\Support;

class Delivery
{
    public const UNIT_KG = ['kg' => 1, 'bag' => 5, 'sack' => 25];

    // TODO: replace with the real buyer-to-farmer distance
    public const DISTANCE_KM = 25;

    private const TIERS = [
        [10, 5], [30, 10], [50, 20], [100, 30], [150, 40], [200, 50],
        [250, 75], [300, 100], [400, 125], [500, 150], [600, 175],
    ];

    public static function requiredKg(int $km): int
    {
        foreach (self::TIERS as [$maxKm, $minKg]) {
            if ($km <= $maxKm) {
                return $minKg;
            }
        }

        return 200;
    }
}
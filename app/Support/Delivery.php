<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Delivery rules (set by the admin): the cart must weigh at least min_kg and every seller's farm must be within max_km
 * of the buyer's pinned location. Otherwise the buyer can only pick up at the seller's place.
 */
class Delivery
{
    public const UNIT_KG = ['kg' => 1, 'bag' => 5, 'sack' => 25];

    public const DEFAULTS = ['min_kg' => 10, 'max_km' => 50];

    public static function rules(): array
    {
        $saved = DB::table('settings')->whereIn('key', array_keys(self::DEFAULTS))->pluck('value', 'key')->all();

        return array_map('floatval', $saved + self::DEFAULTS);
    }

    /** Straight-line (haversine) distance in km. */
    public static function km(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lng2 - $lng1) / 2) ** 2;

        return 6371 * 2 * asin(min(1, sqrt($a)));
    }

    /** Why delivery is not allowed, or null when it is. $sellers need name, pickup_lat and pickup_lng. */
    public static function blocker(float $totalKg, ?float $lat, ?float $lng, iterable $sellers): ?string
    {
        $r = self::rules();

        if ($totalKg < $r['min_kg']) {
            return "Delivery needs at least {$r['min_kg']} kg. Add more or choose pickup.";
        }
        if ($lat === null || $lng === null) {
            return 'Pin your location on the map so we can check the delivery distance.';
        }
        foreach ($sellers as $s) {
            if ($s->pickup_lat === null || $s->pickup_lng === null) {
                return "{$s->name} has not pinned their farm location yet, so only pickup is available.";
            }
            $km = self::km($lat, $lng, (float) $s->pickup_lat, (float) $s->pickup_lng);
            if ($km > $r['max_km']) {
                return sprintf('%s is %.0f km away. Delivery only reaches %s km, so choose pickup.', $s->name, $km, $r['max_km']);
            }
        }

        return null;
    }
}

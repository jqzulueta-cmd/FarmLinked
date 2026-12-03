<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Delivery rules are per seller (platform defaults until the seller sets their own). There is no distance limit: the farther the
 * buyer, the heavier the order must be. What is bought from a seller must weigh min_kg for every started block of max_km between
 * their farm and the buyer's pin (10 kg per 50 km: 10 kg up to 50 km, 20 kg up to 100 km). Otherwise the buyer can only pick up.
 * `max_km` (and the delivery_max_km column) keeps its old name; it is the size of one distance block.
 */
class Delivery
{
    public const UNIT_KG = ['kg' => 1, 'bag' => 5, 'sack' => 25];

    public const DEFAULTS = ['min_kg' => 10, 'max_km' => 50];

    public static function rules(?User $seller = null): array
    {
        $saved = DB::table('settings')->whereIn('key', array_keys(self::DEFAULTS))->pluck('value', 'key')->all();

        $own = array_filter(['min_kg' => $seller?->delivery_min_kg, 'max_km' => $seller?->delivery_max_km], fn ($v) => $v !== null);

        return array_map('floatval', $own + $saved + self::DEFAULTS);
    }

    // delivery fee per seller part, admin-set on the Transactions page (settings table); the seller gets it with the sale
    public const FEE_DEFAULTS = ['fee_base' => 50, 'fee_per_km' => 10];

    public static function feeRates(): array
    {
        $saved = DB::table('settings')->whereIn('key', array_keys(self::FEE_DEFAULTS))->pluck('value', 'key')->all();

        return array_map('floatval', $saved + self::FEE_DEFAULTS);
    }

    /** Fee for one seller's part delivered $km away, in whole pesos. Same formula as resources/js/lib/delivery.ts deliveryFee(). */
    public static function fee(float $km, array $rates): float
    {
        return (float) round($rates['fee_base'] + $rates['fee_per_km'] * $km);
    }

    /** Straight-line (haversine) distance in km. */
    public static function km(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lng2 - $lng1) / 2) ** 2;

        return 6371 * 2 * asin(min(1, sqrt($a)));
    }

    /** Kilos needed to have an order delivered $km away. */
    public static function needKg(array $rules, float $km): float
    {
        return round($rules['min_kg'] * max(1, (int) ceil($km / max(1, $rules['max_km']))), 2);
    }

    /** Why delivery is not allowed, or null when it is. $kg is the weight bought from each seller, keyed by seller id. */
    public static function blocker(array $kg, ?float $lat, ?float $lng, iterable $sellers): ?string
    {
        foreach ($sellers as $s) {
            $min = self::rules($s)['min_kg'];
            if (($kg[$s->id] ?? 0) < $min) {
                return "{$s->name} delivers orders of at least {$min} kg. Add more or choose pickup.";
            }
        }
        if ($lat === null || $lng === null) {
            return 'Pin your location on the map so we can check the delivery distance.';
        }
        foreach ($sellers as $s) {
            if ($s->pickup_lat === null || $s->pickup_lng === null) {
                return "{$s->name} has not pinned their farm location yet, so only pickup is available.";
            }
            $km = self::km($lat, $lng, (float) $s->pickup_lat, (float) $s->pickup_lng);
            $need = self::needKg(self::rules($s), $km);
            if (($kg[$s->id] ?? 0) < $need) {
                return sprintf('%s is %.0f km away, so delivery needs at least %s kg. Add %s kg more or choose pickup.', $s->name, $km, $need, round($need - ($kg[$s->id] ?? 0), 2));
            }
        }

        return null;
    }
}

<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

class Catalog
{
    public const CATEGORIES = [
        'Vegetables'          => ['kg', 'bag', 'bundle'],
        'Fruits'              => ['kg', 'piece', 'box'],
        'Meat and Poultry'    => ['kg', 'pack'],
        'Eggs'                => ['piece', 'tray'],
        'Fish and Seafood'    => ['kg', 'piece', 'pack'],
        'Rice and Grains'     => ['kg', 'sack'],
        'Herbs and Spices'    => ['kg', 'bundle', 'pack'],
        'Dairy Products'      => ['liter', 'pack', 'piece'],
        'Seeds and Seedlings' => ['pack', 'sachet', 'piece'],
        'Farm Supplies'       => ['piece', 'pack', 'sack', 'liter'],
    ];

    /**
     * Checks the farmer's unit choices and returns a clean map,
     * e.g. ['piece' => 1, 'tray' => 30]
     */
    public static function normalize(string $category, string $base, array $options): array
    {
        $allowed = self::CATEGORIES[$category] ?? [];

        if (! in_array($base, $allowed, true)) {
            throw ValidationException::withMessages([
                'unit' => 'Pick a unit that belongs to this category.',
            ]);
        }

        $clean = [$base => 1];

        foreach ($options as $unit => $factor) {
            if ($unit === $base || ! in_array($unit, $allowed, true)) {
                continue;
            }

            if (! is_numeric($factor) || $factor <= 0) {
                throw ValidationException::withMessages([
                    "unit_options.$unit" => "Enter how many $base are in one $unit.",
                ]);
            }

            $clean[$unit] = (float) $factor;
        }

        return $clean;
    }
}
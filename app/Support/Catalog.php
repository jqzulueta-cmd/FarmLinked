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

    // Egg sizes with a typical weight per piece in kg (PNS egg size bands); prefills "1 piece weighs".
    public const EGG_SIZES = ['Small' => 0.048, 'Medium' => 0.053, 'Large' => 0.058, 'Extra Large' => 0.063];

    /** Adds the size to the name ("Farm Eggs (Large)") so cart, orders and receipts show it, unless the name already says it. */
    public static function sizedName(string $name, ?string $size): string
    {
        return ! $size || preg_match('/\b' . preg_quote($size, '/') . '\b/i', $name) ? $name : "{$name} ({$size})";
    }

    /** Undo sizedName() for the edit form, so changing the size does not stack "(Large) (Small)". */
    public static function baseName(string $name, ?string $size): string
    {
        return $size ? preg_replace('/ \(' . preg_quote($size, '/') . '\)$/', '', $name) : $name;
    }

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
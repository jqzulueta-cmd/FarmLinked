<?php

namespace App\Models;

use App\Support\Delivery;
use Illuminate\Database\Eloquent\Model;

class CartItem extends Model
{
    protected $guarded = [];

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public static function summaryFor(int $userId): array
    {
        $rows = static::with('product')
            ->where('user_id', $userId)
            ->get()
            ->map(function ($i) {
                $info = $i->product->unitInfo($i->unit)
                    ?? $i->product->unitInfo($i->product->unit);

                return [
                    'id' => $i->id,
                    'product_id' => $i->product_id,
                    'name' => $i->product->name,
                    'photo' => $i->product->photo_url,
                    'unit' => $info['unit'],
                    'quantity' => $i->quantity,
                    'base_qty' => $i->quantity * $info['factor'],
                    'kg' => round($i->quantity * $info['kg'], 3),
                    'unit_price' => $info['price'],
                    'subtotal' => round($i->quantity * $info['price'], 2),
                    'max' => $info['max'],
                ];
            })
            ->values();

        return [
            'items' => $rows,
            'subtotal' => round($rows->sum('subtotal'), 2),
            'totalKg' => round($rows->sum('kg'), 2),
            'needKg' => Delivery::rules()['min_kg'],
            'maxKm' => Delivery::rules()['max_km'],
        ];
    }
}
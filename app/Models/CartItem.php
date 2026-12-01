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
                    'seller_id' => $i->product->user_id,
                    'name' => $i->product->name,
                    'photo' => $i->product->photo_url,
                    'preorder' => $i->product->preOrderDate(),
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

        // ready items and pre-order items become separate orders, so delivery rules apply per seller per order.
        // Report the part that is furthest from its seller's minimum.
        $sellers = User::whereIn('id', $rows->pluck('seller_id')->unique())->get()->keyBy('id');
        $parts = $rows->groupBy(fn ($r) => $r['seller_id'] . '|' . ($r['preorder'] ? 'pre' : 'ready'))
            ->map(fn ($g) => ['seller' => $sellers[$g->first()['seller_id']], 'kg' => round($g->sum('kg'), 2), 'pre' => (bool) $g->first()['preorder']])
            ->values();
        $limit = $parts->sortByDesc(fn ($p) => Delivery::rules($p['seller'])['min_kg'] - $p['kg'])->first();
        $split = $parts->contains('pre', true) && $parts->contains('pre', false);

        return [
            'items' => $rows,
            'subtotal' => round($rows->sum('subtotal'), 2),
            'totalKg' => round($rows->sum('kg'), 2),
            'split' => $split,
            'needKg' => Delivery::rules($limit['seller'] ?? null)['min_kg'],
            'deliveryKg' => $limit['kg'] ?? 0,
            'deliveryFrom' => $parts->count() > 1 ? $limit['seller']->name . ($split ? ($limit['pre'] ? ' (pre-order items)' : ' (ready items)') : '') : null,
            // each part with its seller's pin and rule, so checkout can show the kilos needed for the buyer's distance
            'drops' => $parts->map(fn ($p) => [
                'from' => $p['seller']->name . ($split ? ($p['pre'] ? ' (pre-order items)' : ' (ready items)') : ''),
                'kg' => $p['kg'],
                'minKg' => Delivery::rules($p['seller'])['min_kg'],
                'stepKm' => Delivery::rules($p['seller'])['max_km'],
                'lat' => $p['seller']->pickup_lat === null ? null : (float) $p['seller']->pickup_lat,
                'lng' => $p['seller']->pickup_lng === null ? null : (float) $p['seller']->pickup_lng,
            ])->all(),
        ];
    }
}
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    protected $fillable = [
        'user_id', 'name', 'description', 'price', 'unit', 'stock', 'harvest_date', 'best_before', 'photo_path', 'status',
        'category', 'kg_per_base', 'unit_options', 'size', 'low_stock',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'stock' => 'decimal:3',
        'harvest_date' => 'date',
        'best_before' => 'date',
        'kg_per_base' => 'float',
        'unit_options' => 'array',
    ];

    /** Still selling but down to the farmer's warning level (sold out shows as "Out of stock" instead). */
    public function isLowOnStock(): bool
    {
        return $this->low_stock !== null && (float) $this->stock > 0 && (float) $this->stock <= (float) $this->low_stock;
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /* Same farmer, second name (ShopController uses ->user) */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /* Needs `php artisan storage:link` once so /storage/... is public */
    public function photoUrl(): ?string
    {
        return $this->photo_path ? asset('storage/' . $this->photo_path) : null;
    }

    /* Lets other code use $product->photo_url */
    public function getPhotoUrlAttribute(): ?string
    {
        return $this->photoUrl();
    }

    /** A harvest date still ahead (Manila day) makes this a pre-order; returns that date, else null. */
    public function preOrderDate(): ?string
    {
        return $this->harvest_date && $this->harvest_date->toDateString() > now('Asia/Manila')->toDateString()
            ? $this->harvest_date->format('M j, Y')
            : null;
    }

    /** Units this product is sold in, e.g. ['piece' => 1, 'tray' => 30] */
    public function options(): array
    {
        $o = $this->unit_options ?: [];
        $o[$this->unit] = 1;

        return $o;
    }

    /** Price, kg weight and max quantity for ONE unit of this product */
    public function unitInfo(string $unit): ?array
    {
        $factor = $this->options()[$unit] ?? null;

        if (! $factor) {
            return null;
        }

        return [
            'unit' => $unit,
            'factor' => (float) $factor,
            'price' => round($this->price * $factor, 2),
            'kg' => round($factor * ($this->kg_per_base ?: 1), 3),
            'max' => (int) floor($this->stock / $factor),
        ];
    }

    public function unitList(): array
    {
        return array_values(array_filter(
            array_map(fn ($u) => $this->unitInfo($u), array_keys($this->options()))
        ));
    }
}
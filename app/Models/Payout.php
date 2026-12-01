<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payout extends Model
{
    protected $guarded = [];

    protected $casts = [
        'done_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
    ];

    public const REPORT_DAYS = 14;

    /** Buyer can report a problem until 14 days after the seller shipped (pre-orders can ship weeks after ordering). */
    public function reportWindowOpen(): bool
    {
        return ! $this->shipped_at || $this->shipped_at->gte(now()->subDays(self::REPORT_DAYS));
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function seller()
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function courier()
    {
        return $this->belongsTo(User::class, 'courier_id');
    }
}
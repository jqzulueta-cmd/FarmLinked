<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $guarded = [];

    protected $casts = [
        'paid_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    // seller id => display name (farm name when the seller has one, else account name)
    private $sellerNamesCache;

    public function sellerNames()
    {
        return $this->sellerNamesCache ??= (function () {
            $ids = $this->items->pluck('seller_id')->unique();
            $farms = SellerApplication::whereIn('user_id', $ids)->pluck('farm_name', 'user_id');

            return User::whereIn('id', $ids)->pluck('name', 'id')->map(fn ($name, $id) => $farms[$id] ?? $name);
        })();
    }

    // Meet-up point (address + note) of every seller in this order, for pickup orders
    public function pickupPoints()
    {
        return User::whereIn('id', $this->items->pluck('seller_id')->unique())->get()->map(fn ($u) => [
            'seller' => SellerApplication::where('user_id', $u->id)->value('farm_name') ?? $u->name,
            'address' => $u->pickup_address,
            'note' => $u->pickup_note,
        ])->values();
    }

    public function payouts()
    {
        return $this->hasMany(Payout::class);
    }
}
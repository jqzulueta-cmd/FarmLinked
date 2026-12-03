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

    /** sellerNames() for a whole list of orders in two queries instead of two per order. Orders must have items loaded. */
    public static function preloadSellerNames($orders): void
    {
        $ids = collect($orders)->flatMap(fn (self $o) => $o->items->pluck('seller_id'))->unique();
        if ($ids->isEmpty()) {
            return;
        }
        $farms = SellerApplication::whereIn('user_id', $ids)->pluck('farm_name', 'user_id');
        $names = User::whereIn('id', $ids)->pluck('name', 'id')->map(fn ($name, $id) => $farms[$id] ?? $name);

        foreach ($orders as $o) {
            $o->sellerNamesCache = $names->only($o->items->pluck('seller_id')->unique()->all());
        }
    }

    // Meet-up point (address + note) of every seller in this order, for pickup orders
    public function pickupPoints()
    {
        $names = $this->sellerNames();

        return User::whereIn('id', $names->keys())->get(['id', 'name', 'pickup_address', 'pickup_note'])->map(fn ($u) => [
            'seller' => $names[$u->id] ?? $u->name,
            'address' => $u->pickup_address,
            'note' => $u->pickup_note,
        ])->values();
    }

    public function payouts()
    {
        return $this->hasMany(Payout::class);
    }

    /** Still needs someone to act: a seller part not yet received or refunded, or a problem report still open. */
    public function scopeUnfinished($query)
    {
        return $query->where(fn ($q) => $q
            ->where(fn ($w) => $w->where('status', '!=', 'cancelled')
                ->whereHas('payouts', fn ($p) => $p->where('status', '!=', 'refunded')->whereNull('received_at')))
            ->orWhereIn('id', Dispute::whereIn('status', ['open', 'escalated'])->select('order_id')));
    }

    /** Buyer may cancel the whole order only while no seller has accepted it. */
    public function canCancel(): bool
    {
        return in_array($this->status, ['pending', 'processing']) && $this->payouts()->where('fulfillment_status', '!=', 'pending')->doesntExist();
    }

    /** Order status follows the sellers still in it; refunded (rejected) parts no longer hold it back. */
    public function syncFulfillment(): void
    {
        $live = $this->payouts()->where('status', '!=', 'refunded')->pluck('fulfillment_status');

        if ($live->isEmpty()) {
            $this->update(['status' => 'cancelled']);
        } elseif ($live->every(fn ($s) => $s === 'shipped')) {
            $this->update(['status' => 'shipped']);
        } elseif ($live->every(fn ($s) => in_array($s, ['confirmed', 'shipped']))) {
            $this->update(['status' => 'confirmed']);
        } else {
            $this->touch(); // nothing changed for the order as a whole, but the buyer's notification should refresh
        }
    }
}
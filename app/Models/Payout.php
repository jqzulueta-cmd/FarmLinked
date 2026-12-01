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
        'cancel_requested_at' => 'datetime',
        'cancel_declined_at' => 'datetime',
    ];

    public const REPORT_DAYS = 14;

    public function deliveryPhotoUrl(): ?string
    {
        return $this->delivery_photo_path ? "/payouts/{$this->id}/delivery-photo" : null;
    }

    /** Buyer can report a problem until 14 days after the seller shipped (pre-orders can ship weeks after ordering). */
    public function reportWindowOpen(): bool
    {
        return ! $this->shipped_at || $this->shipped_at->gte(now()->subDays(self::REPORT_DAYS));
    }

    /** Seller can't ship before the latest harvest date among their pre-ordered items; returns that date, else null. */
    public function waitingForHarvest(): ?string
    {
        return $this->order->items()->where('seller_id', $this->seller_id)->with('product')->get()
            ->map(fn ($i) => $i->product)
            ->filter(fn ($p) => $p?->preOrderDate())
            ->sortByDesc('harvest_date')
            ->first()?->preOrderDate();
    }

    /** Buyer may ask to cancel this part: once the order can no longer be cancelled outright, until it ships. One request only. */
    public function canRequestCancel(Order $order): bool
    {
        return in_array($this->fulfillment_status, ['pending', 'confirmed']) && ! in_array($this->status, ['refunded', 'awaiting_payment'])
            && ! $this->cancel_requested_at && ! $order->canCancel();
    }

    /** A cancellation request still waiting for the seller's answer. */
    public function cancelPending(): bool
    {
        return $this->cancel_requested_at && ! $this->cancel_declined_at && $this->status !== 'refunded' && $this->fulfillment_status !== 'shipped';
    }

    /** What the buyer's screens need to know about cancelling this part. */
    public function cancelState(Order $order): array
    {
        return [
            'can_request_cancel' => $this->canRequestCancel($order),
            'cancel_state' => $this->cancelPending() ? 'pending' : ($this->cancel_declined_at ? 'declined' : null),
        ];
    }

    /** Buyer can report this seller's part: accepted, not refunded, no report in progress, still in the window. */
    public function canReport(?Dispute $latest): bool
    {
        return $this->fulfillment_status !== 'pending' && $this->status !== 'refunded'
            && ! ($latest && $latest->isActive()) && $this->reportWindowOpen();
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
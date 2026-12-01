<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Dispute extends Model
{
    public const REASONS = [
        'not_received' => 'I did not receive my order',
        'wrong_item' => 'Wrong item',
        'damaged' => 'Damaged or spoiled',
        'quality' => 'Not as described / poor quality',
        'other' => 'Other',
    ];

    /** The seller has this long to answer before the report goes to the admin. */
    public const SELLER_REPLY_HOURS = 48;

    protected $guarded = [];

    protected $casts = ['resolved_at' => 'datetime'];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function payout()
    {
        return $this->belongsTo(Payout::class);
    }

    public function buyer()
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function seller()
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    /** Unanswered reports go to the admin. An escalated report with no seller_response is one of these (urgent). */
    public static function escalateOverdue(): void
    {
        foreach (self::where('status', 'open')->where('created_at', '<=', now()->subHours(self::SELLER_REPLY_HOURS))->get() as $d) {
            // the status check keeps two requests at once from logging it twice
            if (self::whereKey($d->id)->where('status', 'open')->update(['status' => 'escalated'])) {
                \App\Support\Billing::log($d->order_id, 'dispute_escalated', $d->payout, null, "Dispute #{$d->id}: seller did not reply in time", null);
            }
        }
    }

    public function photoUrl(): ?string
    {
        return $this->photo_path ? "/disputes/{$this->id}/photo" : null;
    }

    public function isActive(): bool
    {
        return in_array($this->status, ['open', 'escalated']);
    }
}

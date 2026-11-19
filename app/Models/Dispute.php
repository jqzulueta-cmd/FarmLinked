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

    public function isActive(): bool
    {
        return in_array($this->status, ['open', 'escalated']);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BillingLog extends Model
{
    public const UPDATED_AT = null; // append-only: rows are never edited

    protected $guarded = [];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}

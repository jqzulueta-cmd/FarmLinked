<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A buyer/seller report against another user or one of their listings. The admin warns, hides the listing, suspends, or dismisses. */
class Report extends Model
{
    public const REASONS = [
        'scam' => 'Scam or fraud',
        'fake' => 'Fake or misleading listing',
        'prohibited' => 'Prohibited item',
        'abuse' => 'Rude or abusive behavior',
        'other' => 'Something else',
    ];

    protected $fillable = ['reporter_id', 'user_id', 'product_id', 'reason', 'details', 'status', 'admin_note', 'handled_at'];

    protected $casts = ['handled_at' => 'datetime'];

    public function reporter()
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierApplication extends Model
{
    public const VEHICLES = ['Motorcycle', 'Bicycle', 'Tricycle', 'Car', 'Van or truck'];

    protected $fillable = [
        'user_id', 'full_name', 'phone', 'vehicle', 'plate', 'area',
        'id_type', 'id_photo_path', 'license_photo_path', 'status', 'admin_note', 'reviewed_by', 'reviewed_at',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

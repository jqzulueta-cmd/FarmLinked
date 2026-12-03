<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

// sign-up sends a verification email; checkout and "apply to sell" need it (routes/web.php) once real mail is set up
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        // no 'role': a stray update($request->all()) must never let someone make themselves admin; set it with forceFill
        'age',
        'phone',
        'address',
        'address_lat',
        'address_lng',
        'landmark',
        'terms_accepted_at',
        'notifications_read_at',
        'email_order_updates',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /** The pages read `user.avatar`; it is null until a photo is uploaded, so initials show instead. */
    protected $appends = ['avatar'];

    public function getAvatarAttribute(): ?string
    {
        return $this->profile_photo_path ? asset('storage/' . $this->profile_photo_path) : null;
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'address_lat' => 'float',
            'address_lng' => 'float',
            'terms_accepted_at' => 'datetime',
            'notifications_read_at' => 'datetime',
            'email_order_updates' => 'boolean',
        ];
    }

    /** A seller can only sell once buyers know where the farm is: address plus map pin. */
    public function hasPickupPin(): bool
    {
        return filled($this->pickup_address) && $this->pickup_lat !== null && $this->pickup_lng !== null;
    }
}

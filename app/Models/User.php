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
        // the user record is shared with every page; payout details are passed only where needed
        'payout_method',
        'payout_name',
        'payout_bank',
        'payout_number',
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
            'payout_number' => 'encrypted',
        ];
    }

    /** Where to send this seller's money, or null if not set. The seller sees the number masked; the admin needs it whole. */
    public function payoutAccount(bool $masked = true): ?array
    {
        if (! $this->payout_method) {
            return null;
        }
        $n = (string) $this->payout_number;

        return [
            'method' => $this->payout_method === 'gcash' ? 'GCash' : $this->payout_bank,
            'name' => $this->payout_name,
            'number' => $masked ? trim(substr($n, 0, $this->payout_method === 'gcash' ? 4 : 0) . ' ••• ' . substr($n, -4)) : $n,
        ];
    }

    /** A seller can only sell once buyers know where the farm is: address plus map pin. */
    public function hasPickupPin(): bool
    {
        return filled($this->pickup_address) && $this->pickup_lat !== null && $this->pickup_lng !== null;
    }
}

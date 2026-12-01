<?php

namespace App\Support;

use App\Models\Dispute;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Users delete their own account once every order, payment and report is finished. */
class Accounts
{
    /** What still has to be finished first, as [text, href] for the Settings checklist. Empty = can delete. */
    public static function blockers(User $user): array
    {
        $out = [];
        $add = function (int $n, string $one, string $many, string $href) use (&$out) {
            if ($n > 0) {
                $out[] = ['text' => $n === 1 ? $one : str_replace(':n', (string) $n, $many), 'href' => $href];
            }
        };
        $live = fn () => Payout::where('status', '!=', 'refunded');

        // as a buyer: orders not received yet (includes pre-orders and pending cancel requests)
        $add($live()->whereNull('received_at')->whereHas('order', fn ($q) => $q->where('user_id', $user->id))->count(),
            '1 order you have not received yet', ':n orders you have not received yet', '/orders');

        // as a seller: orders to finish, money still held, cash commission not paid
        $add($live()->where('seller_id', $user->id)->whereNull('received_at')->count(),
            '1 order to finish', ':n orders to finish', '/farmer/orders');
        $held = (float) Payout::where('seller_id', $user->id)->where('status', 'holding')->whereNotNull('received_at')->sum('net');
        if ($held > 0) {
            $out[] = ['text' => 'PHP ' . number_format($held, 2) . ' still held for you until a report is decided', 'href' => '/farmer/earnings'];
        }
        $due = (float) Payout::where('seller_id', $user->id)->where('status', 'commission_due')->sum('commission');
        if ($due > 0) {
            $out[] = ['text' => 'PHP ' . number_format($due, 2) . ' commission not paid yet', 'href' => '/farmer/earnings'];
        }

        // as a courier: deliveries not dropped off yet
        $add($live()->where('courier_id', $user->id)->where('fulfillment_status', 'shipped')->whereNull('delivered_at')->whereNull('received_at')->count(),
            '1 delivery on the way', ':n deliveries on the way', '/courier');

        // reports still open, as the buyer or the seller
        $add(Dispute::whereIn('status', ['open', 'escalated'])->where('buyer_id', $user->id)->count(),
            '1 report you opened is still open', ':n reports you opened are still open', '/cancellations-refunds');
        $add(Dispute::whereIn('status', ['open', 'escalated'])->where('seller_id', $user->id)->count(),
            '1 report against your order is still open', ':n reports against your orders are still open', '/farmer/orders?tab=reported');

        return $out;
    }

    /**
     * Callers check blockers() first. The account is anonymized, never removed, so its orders, reviews and
     * messages stay traceable; the admin sees who it was in Users > Deleted and Login Activity.
     */
    public static function erase(User $user): void
    {
        $user->refresh(); // every column, so the log below names the right role
        // kept for the admin "just in case" (fraud, refund claims): who it was, before the details are wiped
        rescue(fn () => DB::table('login_activities')->insert([
            'user_id' => $user->id,
            'status' => 'deleted',
            'note' => "{$user->name} <{$user->email}> ({$user->role})",
            'ip_address' => request()?->ip(),
            'user_agent' => Str::limit((string) request()?->userAgent(), 250, ''),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        $photo = $user->profile_photo_path;

        Sellers::shutDown($user->id, null, 'Seller deleted their account'); // hides listings; nothing open is left to refund
        DB::table('cart_items')->where('user_id', $user->id)->delete();
        DB::table('seller_applications')->where('user_id', $user->id)->where('status', 'pending')->update(['status' => 'rejected', 'reviewed_at' => now()]);

        $user->forceFill([
            'name' => 'Deleted user', 'email' => "deleted-{$user->id}@deleted.invalid", 'password' => Str::random(40),
            'phone' => null, 'address' => null, 'address_lat' => null, 'address_lng' => null, 'landmark' => null, 'pickup_address' => null, 'pickup_note' => null, 'pickup_lat' => null, 'pickup_lng' => null,
            'profile_photo_path' => null,
            'suspended_at' => now(),
            'account_deleted_at' => now(),
        ])->save();

        if ($photo) {
            Storage::disk('public')->delete($photo);
        }
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\BillingLog;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/* Seller > Delivery: the seller's own delivery rules and couriers. */
class FarmerDeliveryController extends Controller
{
    public function index(Request $request)
    {
        $me = $this->farmer($request);

        // my own couriers and the shared ones; history only ever lists this seller's orders
        $couriers = User::where('role', 'courier')
            ->where(fn ($q) => $q->where('courier_seller_id', $me->id)->orWhereNull('courier_seller_id'))
            ->orderBy('name')->get();
        $history = Payout::with('order.user:id,name')->where('seller_id', $me->id)->whereIn('courier_id', $couriers->pluck('id'))->latest('id')->get();
        $failed = BillingLog::where('event', 'delivery_failed')->whereIn('payout_id', $history->pluck('id'))->pluck('note', 'payout_id');

        $row = fn (Payout $p) => [
            'id' => $p->id,
            'number' => 'FL-' . str_pad($p->order_id, 5, '0', STR_PAD_LEFT),
            'buyer' => $p->order->user?->name ?? 'Buyer',
            'date' => ($p->delivered_at ?? $p->shipped_at)?->format('M j, Y'),
            'status' => match (true) {
                isset($failed[$p->id]) => 'Failed',
                $p->status === 'refunded' => 'Refunded',
                (bool) ($p->delivered_at ?? $p->received_at) => 'Delivered',
                default => 'On the way',
            },
            'note' => $failed[$p->id] ?? $p->delivery_note,
        ];

        // buyers' stars for each courier, across all sellers they delivered for
        $stars = \Illuminate\Support\Facades\DB::table('courier_ratings')->whereIn('courier_id', $couriers->pluck('id'))
            ->groupBy('courier_id')->selectRaw('courier_id, avg(rating) as avg, count(*) as n')->get()->keyBy('courier_id');

        return Inertia::render('farmer/delivery', [
            'couriers' => $couriers->map(fn (User $c) => [
                'rating' => isset($stars[$c->id]) ? ['avg' => round((float) $stars[$c->id]->avg, 1), 'count' => (int) $stars[$c->id]->n] : null,
                'id' => $c->id,
                'name' => $c->name,
                'phone' => $c->phone,
                'email' => $c->courier_seller_id ? $c->email : null, // a shared courier's sign-in email is not this seller's to see
                'shared' => ! $c->courier_seller_id,
                'suspended' => (bool) $c->suspended_at,
                'deactivated' => (bool) $c->deactivated_at,
                'deliveries' => $history->where('courier_id', $c->id)->map($row)->values(),
            ])->values(),
        ]);
    }

    /* Applies to new orders only: placed orders are not checked again. */
    public function saveRules(Request $request)
    {
        $me = $this->farmer($request);
        $data = $request->validate([
            'min_kg' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:10000'],
            'max_km' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:2000'],
        ]);

        $me->forceFill(['delivery_min_kg' => $data['min_kg'], 'delivery_max_km' => $data['max_km']])->save();

        return back();
    }

    public function addCourier(Request $request)
    {
        $me = $this->farmer($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'digits:11'],
            'password' => ['required', 'string', Password::defaults()],
        ]);

        // role and owner are set here, never taken from the request
        (new User)->forceFill($data + ['role' => 'courier', 'courier_seller_id' => $me->id])->save();

        return back();
    }

    /* Only this seller's own couriers, never the shared ones. A blank password keeps the old one. */
    public function updateCourier(Request $request, User $courier)
    {
        $this->ownCourier($request, $courier);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users', 'email')->ignore($courier->id)],
            'phone' => ['required', 'digits:11'],
            'password' => ['nullable', 'string', Password::defaults()],
        ]);

        $courier->forceFill(array_filter($data, fn ($v) => $v !== null))->save();

        return back();
    }

    /* Deactivated couriers can no longer be given deliveries. Their history stays. */
    public function toggleCourier(Request $request, User $courier)
    {
        $this->ownCourier($request, $courier);

        $busy = ! $courier->deactivated_at && Payout::where('courier_id', $courier->id)->where('fulfillment_status', 'shipped')
            ->whereNull('delivered_at')->whereNull('received_at')->where('status', '!=', 'refunded')->exists();
        if ($busy) {
            throw ValidationException::withMessages(['courier' => "{$courier->name} still has a delivery on the way. Change its courier on the Orders page first."]);
        }

        $courier->forceFill(['deactivated_at' => $courier->deactivated_at ? null : now()])->save();

        return back();
    }

    private function ownCourier(Request $request, User $courier): void
    {
        $me = $this->farmer($request);
        abort_unless($courier->role === 'courier' && $courier->courier_seller_id === $me->id, 403);
    }

    private function farmer(Request $request): User
    {
        abort_unless($request->user()->role === 'farmer', 403);

        return $request->user();
    }
}

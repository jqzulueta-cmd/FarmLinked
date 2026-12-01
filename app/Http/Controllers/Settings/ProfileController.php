<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\Order;
use App\Models\Payout;
use App\Support\Sellers;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return to_route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        // deleting would cascade away orders, payouts and billing logs that other people's money depends on
        $open = fn ($q) => $q->where('status', '!=', 'refunded')->where(fn ($q) => $q->whereNull('received_at')->orWhere('status', 'commission_due'));
        $busy = Payout::where('seller_id', $user->id)->where($open)->exists()
            || Payout::whereHas('order', fn ($q) => $q->where('user_id', $user->id))->where('status', '!=', 'refunded')->whereNull('received_at')->exists()
            || Payout::where('courier_id', $user->id)->where('status', '!=', 'refunded')->whereNull('delivered_at')->whereNull('received_at')->exists(); // courier mid-delivery
        if ($busy) {
            throw ValidationException::withMessages(['password' => 'You still have orders in progress. Finish or cancel them before deleting your account.']);
        }

        Auth::logout();

        if (Order::where('user_id', $user->id)->exists() || Payout::where('seller_id', $user->id)->exists()) {
            // keep the sales history: anonymize the account instead of deleting it
            Sellers::shutDown($user->id, null, 'Seller deleted their account');
            $user->forceFill([
                'name' => 'Deleted user', 'email' => "deleted-{$user->id}@deleted.invalid", 'password' => Str::random(40),
                'phone' => null, 'address' => null, 'pickup_address' => null, 'pickup_note' => null, 'pickup_lat' => null, 'pickup_lng' => null,
                'suspended_at' => now(),
            ])->save();
        } else {
            $user->delete();
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}

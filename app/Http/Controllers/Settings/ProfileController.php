<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Support\Accounts;
use App\Support\Uploads;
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
            'deleteBlockers' => Accounts::blockers($request->user()),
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

    public function updatePhoto(Request $request): RedirectResponse
    {
        $request->validate(
            ['photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']],
            ['photo.max' => 'The photo must be 2 MB or smaller.', 'photo.mimes' => 'Use a JPG, PNG or WEBP photo.'],
        );

        $user = $request->user();
        $old = $user->profile_photo_path;
        $user->forceFill(['profile_photo_path' => Uploads::store($request->file('photo'), 'avatars', 'public')])->save();

        if ($old) {
            Uploads::delete('public', $old);
        }

        return back();
    }

    public function destroyPhoto(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($old = $user->profile_photo_path) {
            $user->forceFill(['profile_photo_path' => null])->save();
            Uploads::delete('public', $old);
        }

        return back();
    }

    /**
     * Delete the user's account, once every order, payment and report is finished (see Accounts::blockers).
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();
        abort_if($user->role === 'admin', 403); // the platform must keep its admin

        if (Accounts::blockers($user)) {
            throw ValidationException::withMessages(['password' => 'Finish the items listed above before deleting your account.']);
        }

        Accounts::erase($user);

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    /** Where FarmLinked sends this user's money: a seller's sales, a buyer's refunds (GCash or bank). */
    public function payoutAccount(Request $request)
    {
        $me = $request->user();

        // "0917 123 4567" and "0917-123-4567" are the same number
        $request->merge(['payout_number' => preg_replace('/\D/', '', (string) $request->input('payout_number'))]);
        $data = $request->validate([
            'payout_method' => ['required', 'in:gcash,bank'],
            'payout_name' => ['required', 'string', 'max:100'],
            'payout_bank' => ['required_if:payout_method,bank', 'nullable', 'string', 'max:60'],
            'payout_number' => ['required', $request->input('payout_method') === 'gcash' ? 'regex:/^09\d{9}$/' : 'regex:/^\d{6,20}$/'],
        ], [
            'payout_number.regex' => $request->input('payout_method') === 'gcash' ? 'Enter your 11-digit GCash number, like 09171234567.' : 'Enter your account number (6 to 20 digits).',
            'payout_bank.required_if' => 'Enter the bank name.',
        ]);
        if ($data['payout_method'] === 'gcash') {
            $data['payout_bank'] = null;
        }

        $me->forceFill($data)->save();

        return back();
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\SellerApplication;
use App\Support\Catalog;
use App\Support\Uploads;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SellerApplicationController extends Controller
{
    /* The "Sell" page: form, or the status of the application */
    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->role === 'farmer') {
            return redirect('/farmer');
        }

        $application = SellerApplication::where('user_id', $user->id)->latest()->first();

        return Inertia::render('sell/apply', [
            'status' => $application?->status,
            'rejectionNote' => $application?->status === 'rejected' ? $application->admin_note : null,
            'submitted' => $application?->created_at->diffForHumans(),
            'prefillName' => $user->name,
            'prefillPhone' => $user->phone,
            'categories' => array_keys(Catalog::CATEGORIES),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->role === 'buyer', 403); // couriers cannot become sellers too

        $latest = SellerApplication::where('user_id', $user->id)->latest()->first();
        if ($latest && $latest->status === 'pending') {
            return redirect()->route('sell.apply');
        }
        if (\App\Models\CourierApplication::where('user_id', $user->id)->where('status', 'pending')->exists()) {
            throw \Illuminate\Validation\ValidationException::withMessages(['full_name' => 'Your courier application is still being reviewed. An account can be a seller or a courier, not both.']);
        }

        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'digits:11'],
            'farm_name' => ['nullable', 'string', 'max:120'],
            'farm_address' => ['required', 'string', 'max:255'],
            'crops' => ['required', 'array', 'min:1'], // what they plan to sell
            'crops.*' => ['distinct', Rule::in([...array_keys(Catalog::CATEGORIES), 'Other'])],
            // 80 keeps every category plus this text inside the 255-character column
            'other_crop' => [Rule::requiredIf(in_array('Other', (array) $request->input('crops'))), 'nullable', 'string', 'max:80'],
            'farm_size' => ['nullable', 'string', 'max:60'],
            'id_type' => ['required', 'string', 'max:60'],
            'id_photo' => ['required', 'image', 'max:4096'],
            'farm_photo' => ['nullable', 'image', 'max:4096'],
            'agree' => ['accepted'],
            'consent_id' => ['accepted'], // separate consent: a government ID is sensitive personal information
        ], [
            'consent_id.accepted' => 'Please give your consent so we can check your ID.',
            'crops.required' => 'Choose at least one thing you will sell.',
            'other_crop.required' => 'Please specify what else you will sell.',
        ]);

        // saved as one line, for example "Vegetables, Eggs, Other: Honey"
        $sells = array_map(fn ($c) => $c === 'Other' ? 'Other: ' . $data['other_crop'] : $c, $data['crops']);

        // IDs are private: stored on the "local" disk, not the public one.
        SellerApplication::create([
            'user_id' => $user->id,
            'full_name' => $data['full_name'],
            'phone' => $data['phone'],
            // no farm name given: use the applicant's name, so buyers always see one
            'farm_name' => $data['farm_name'] ?? $data['full_name'] . "'s Farm",
            'farm_address' => $data['farm_address'],
            'crops' => implode(', ', $sells),
            'farm_size' => $data['farm_size'] ?? null,
            'id_type' => $data['id_type'],
            'id_photo_path' => Uploads::store($request->file('id_photo'), 'seller-applications', 'local'),
            'farm_photo_path' => Uploads::store($request->file('farm_photo'), 'seller-applications', 'local'),
            'status' => 'pending',
        ]);

        $user->forceFill(['seller_status' => 'pending'])->save();

        return redirect()->route('sell.apply');
    }
}

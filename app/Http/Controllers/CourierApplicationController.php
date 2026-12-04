<?php

namespace App\Http\Controllers;

use App\Models\CourierApplication;
use App\Models\SellerApplication;
use App\Support\Uploads;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/* "Deliver with FarmLinked": a buyer applies to become a shared courier that any seller can hand orders to. */
class CourierApplicationController extends Controller
{
    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        if ($user->role !== 'buyer') {
            return redirect('/dashboard'); // one role per account: sellers and couriers cannot apply
        }

        $application = CourierApplication::where('user_id', $user->id)->latest()->first();

        return Inertia::render('deliver/apply', [
            'status' => $application?->status,
            'rejectionNote' => $application?->status === 'rejected' ? $application->admin_note : null,
            'submitted' => $application?->created_at->diffForHumans(),
            'prefillName' => $user->name,
            'prefillPhone' => $user->phone,
            'vehicles' => CourierApplication::VEHICLES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->role === 'buyer', 403);

        if (CourierApplication::where('user_id', $user->id)->where('status', 'pending')->exists()) {
            return redirect()->route('deliver.apply');
        }
        if (SellerApplication::where('user_id', $user->id)->where('status', 'pending')->exists()) {
            throw ValidationException::withMessages(['full_name' => 'Your seller application is still being reviewed. An account can be a seller or a courier, not both.']);
        }

        $bike = $request->input('vehicle') === 'Bicycle'; // no plate or license needed
        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'digits:11'],
            'vehicle' => ['required', Rule::in(CourierApplication::VEHICLES)],
            'plate' => [Rule::requiredIf(! $bike), 'nullable', 'string', 'max:20'],
            'area' => ['required', 'string', 'max:255'],
            'id_type' => ['required', 'string', 'max:60'],
            'id_photo' => ['required', 'image', 'max:4096'],
            'license_photo' => [Rule::requiredIf(! $bike), 'nullable', 'image', 'max:4096'],
            'agree' => ['accepted'],
            'consent_id' => ['accepted'], // separate consent: a government ID is sensitive personal information
        ], [
            'consent_id.accepted' => 'Please give your consent so we can check your ID.',
            'plate.required' => 'Enter your plate number.',
            'license_photo.required' => "Add a photo of your driver's license.",
        ]);

        // IDs are private: stored on the "local" disk, not the public one.
        CourierApplication::create([
            'user_id' => $user->id,
            'full_name' => $data['full_name'],
            'phone' => $data['phone'],
            'vehicle' => $data['vehicle'],
            'plate' => $bike ? null : strtoupper($data['plate']),
            'area' => $data['area'],
            'id_type' => $data['id_type'],
            'id_photo_path' => Uploads::store($request->file('id_photo'), 'courier-applications', 'local'),
            'license_photo_path' => $bike ? null : Uploads::store($request->file('license_photo'), 'courier-applications', 'local'),
            'status' => 'pending',
        ]);

        return redirect()->route('deliver.apply');
    }
}

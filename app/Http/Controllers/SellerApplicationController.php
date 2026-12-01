<?php

namespace App\Http\Controllers;

use App\Models\SellerApplication;
use App\Support\Uploads;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->role === 'farmer', 403);

        $latest = SellerApplication::where('user_id', $user->id)->latest()->first();
        if ($latest && $latest->status === 'pending') {
            return redirect()->route('sell.apply');
        }

        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'farm_name' => ['required', 'string', 'max:120'],
            'farm_address' => ['required', 'string', 'max:255'],
            'crops' => ['required', 'string', 'max:255'],
            'farm_size' => ['nullable', 'string', 'max:60'],
            'id_type' => ['required', 'string', 'max:60'],
            'id_photo' => ['required', 'image', 'max:4096'],
            'farm_photo' => ['nullable', 'image', 'max:4096'],
            'agree' => ['accepted'],
        ]);

        // IDs are private: stored on the "local" disk, not the public one.
        SellerApplication::create([
            'user_id' => $user->id,
            'full_name' => $data['full_name'],
            'phone' => $data['phone'],
            'farm_name' => $data['farm_name'],
            'farm_address' => $data['farm_address'],
            'crops' => $data['crops'],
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

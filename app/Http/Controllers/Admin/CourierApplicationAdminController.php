<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CourierApplication;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CourierApplicationAdminController extends Controller
{
    public function index(): Response
    {
        $applications = CourierApplication::with('user:id,name,email')
            ->latest()
            ->get()
            ->map(fn (CourierApplication $a) => [
                'id' => $a->id,
                'status' => $a->status,
                'full_name' => $a->full_name,
                'email' => $a->user?->email,
                'phone' => $a->phone,
                'vehicle' => $a->vehicle,
                'plate' => $a->plate,
                'area' => $a->area,
                'id_type' => $a->id_type,
                'has_license' => (bool) $a->license_photo_path,
                'admin_note' => $a->admin_note,
                'submitted' => $a->created_at->format('M d, Y g:i A'),
            ]);

        return Inertia::render('admin/courier-applications', ['applications' => $applications]);
    }

    public function approve(Request $request, CourierApplication $application): RedirectResponse
    {
        abort_unless($application->status === 'pending', 422);
        // one role per account: someone who became a seller meanwhile cannot also be a courier
        abort_unless($application->user->role === 'buyer', 422, 'This account is no longer a buyer.');

        DB::transaction(function () use ($request, $application) {
            $application->update(['status' => 'approved', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);

            // a shared courier (no courier_seller_id): every seller can hand deliveries to them
            $application->user->forceFill(['role' => 'courier', 'courier_seller_id' => null, 'phone' => $application->phone])->save();
        });

        return back();
    }

    public function reject(Request $request, CourierApplication $application): RedirectResponse
    {
        abort_unless($application->status === 'pending', 422);

        $data = $request->validate(['admin_note' => ['required', 'string', 'max:500']]);

        $application->update([
            'status' => 'rejected',
            'admin_note' => $data['admin_note'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return back();
    }

    /* Streams the private ID / license photo to the admin only */
    public function file(CourierApplication $application, string $type)
    {
        $path = match ($type) {
            'id' => $application->id_photo_path,
            'license' => $application->license_photo_path,
            default => null,
        };

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }
}

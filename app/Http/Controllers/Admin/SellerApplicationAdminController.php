<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SellerApplication;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SellerApplicationAdminController extends Controller
{
    public function index(): Response
    {
        $applications = SellerApplication::with('user:id,name,email')
            ->latest()
            ->get()
            ->map(fn (SellerApplication $a) => [
                'id' => $a->id,
                'status' => $a->status,
                'full_name' => $a->full_name,
                'email' => $a->user?->email,
                'phone' => $a->phone,
                'farm_name' => $a->farm_name,
                'farm_address' => $a->farm_address,
                'crops' => $a->crops,
                'farm_size' => $a->farm_size,
                'id_type' => $a->id_type,
                'has_farm_photo' => (bool) $a->farm_photo_path,
                'admin_note' => $a->admin_note,
                'submitted' => $a->created_at->format('M d, Y g:i A'),
            ]);

        return Inertia::render('admin/seller-applications', ['applications' => $applications]);
    }

    public function approve(Request $request, SellerApplication $application): RedirectResponse
    {
        abort_unless($application->status === 'pending', 422);
        abort_unless($application->user->role === 'buyer', 422, 'This account is no longer a buyer.'); // e.g. became a courier meanwhile

        DB::transaction(function () use ($request, $application) {
            $application->update([
                'status' => 'approved',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            // The approved user becomes a farmer (gets the seller pages and sidebar).
            $application->user->forceFill(['role' => 'farmer', 'seller_status' => 'approved'])->save();
        });

        return back();
    }

    public function reject(Request $request, SellerApplication $application): RedirectResponse
    {
        abort_unless($application->status === 'pending', 422);

        $data = $request->validate(['admin_note' => ['required', 'string', 'max:500']]);

        $application->update([
            'status' => 'rejected',
            'admin_note' => $data['admin_note'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);
        $application->user->forceFill(['seller_status' => 'rejected'])->save();

        return back();
    }

    /* Streams the private ID / farm photo to the admin only */
    public function file(SellerApplication $application, string $type)
    {
        $path = match ($type) {
            'id' => $application->id_photo_path,
            'farm' => $application->farm_photo_path,
            default => null,
        };

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }
}

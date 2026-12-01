<?php

namespace App\Http\Controllers;

use App\Models\Dispute;
use App\Models\Payout;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/* Delivery and report photos are private files: only the people involved (and the admin) can open them. */
class PhotoController extends Controller
{
    public function delivery(Request $request, Payout $payout)
    {
        return $this->show($request, $payout->delivery_photo_path, [$payout->courier_id, $payout->seller_id, $payout->order->user_id]);
    }

    public function dispute(Request $request, Dispute $dispute)
    {
        return $this->show($request, $dispute->photo_path, [$dispute->buyer_id, $dispute->seller_id]);
    }

    private function show(Request $request, ?string $path, array $allowed)
    {
        abort_unless($request->user()->role === 'admin' || in_array($request->user()->id, $allowed), 403);
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }
}

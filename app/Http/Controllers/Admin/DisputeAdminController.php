<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Dispute;
use App\Support\Refunds;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DisputeAdminController extends Controller
{
    public function index()
    {
        // urgent (seller never replied) first, then the longest waiting
        $rows = Dispute::with(['buyer:id,name,payout_method,payout_name,payout_bank,payout_number', 'seller:id,name', 'payout'])->latest()->limit(100)->get()
            ->sortBy(fn (Dispute $d) => [$d->status === 'escalated' && $d->seller_response === null ? 0 : 1, $d->isActive() ? $d->id : -$d->id])->values()
            ->map(fn (Dispute $d) => [
            'id' => $d->id,
            'order' => 'FL-' . str_pad($d->order_id, 5, '0', STR_PAD_LEFT),
            'buyer' => $d->buyer?->name,
            // where to send a refund (the admin needs the whole number)
            'refund_to' => $d->buyer?->payoutAccount(masked: false),
            'seller' => $d->seller?->name,
            'amount' => (float) $d->payout->gross,
            'reason' => Dispute::REASONS[$d->reason] ?? $d->reason,
            'details' => $d->details,
            'status' => $d->status,
            'seller_response' => $d->seller_response,
            'resolution_note' => $d->resolution_note,
            'resolved_by' => $d->resolved_by,
            'when' => $d->created_at->diffForHumans(),
            'photo' => $d->photoUrl(),
            'delivery_photo' => $d->payout->deliveryPhotoUrl(),
        ]);

        return Inertia::render('admin/disputes', ['disputes' => $rows]);
    }

    /* Admin decides: refund the buyer, or reject the report. Works on open and escalated reports. */
    public function resolve(Request $request, Dispute $dispute)
    {
        abort_unless($dispute->isActive(), 422);

        $data = $request->validate([
            'outcome' => ['required', 'in:refund,reject'],
            'note' => ['required', 'string', 'max:1000'],
        ]);

        Refunds::resolve($dispute, $data['outcome'], 'admin', $request->user()->id, $data['note']);
        $num = \App\Support\Notify::number($dispute->order_id);
        $result = $data['outcome'] === 'refund' ? 'the buyer is refunded' : 'no refund, the held money goes to the seller';
        foreach ([[$dispute->buyer_id, '/cancellations-refunds'], [$dispute->seller_id, '/farmer/orders?tab=reported']] as [$to, $url]) {
            \App\Support\Notify::send($to, "Report on {$num} decided", "FarmLinked decided the report on order {$num}: {$result}. Note: {$data['note']}", $url);
        }

        return back();
    }
}

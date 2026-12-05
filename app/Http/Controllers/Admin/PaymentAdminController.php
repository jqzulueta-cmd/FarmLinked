<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BillingLog;
use App\Models\Payout;
use App\Support\Billing;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PaymentAdminController extends Controller
{
    private function number(int $id): string
    {
        return 'FL-' . str_pad($id, 5, '0', STR_PAD_LEFT);
    }

    private function row(Payout $p): array
    {
        return [
            'id' => $p->id,
            'order' => $this->number($p->order_id),
            'seller' => $p->seller?->name,
            'buyer' => $p->order?->user?->name,
            'fulfillment' => $p->fulfillment_status,
            // pickup orders: the seller's meet-up point
            'pickup' => $p->order?->fulfillment === 'pickup'
                ? ['address' => $p->seller?->pickup_address, 'note' => $p->seller?->pickup_note]
                : null,
            'gross' => (float) $p->gross,
            'commission' => (float) $p->commission,
            'net' => (float) $p->net,
            // online orders: where to send the seller's money (the admin needs the whole number)
            'payout_account' => $p->mode === 'release' ? $p->seller?->payoutAccount(masked: false) : null,
            'mode' => $p->mode,
            'status' => $p->status,
            'reference' => $p->reference,
            'when' => ($p->done_at ?? $p->created_at)->diffForHumans(),
        ];
    }

    public function index()
    {
        // in progress = not yet received by the buyer, or a cash commission still owed
        $pending = Payout::with(['seller:id,name,pickup_address,pickup_note,payout_method,payout_name,payout_bank,payout_number', 'order.user:id,name'])
            ->where(fn ($q) => $q->whereIn('status', ['commission_due', 'holding'])->orWhere(fn ($q) => $q->where('status', 'released')->whereNull('received_at')))
            ->oldest()
            ->get()
            ->map(fn (Payout $p) => $this->row($p));

        $history = Payout::with(['seller:id,name,pickup_address,pickup_note', 'order.user:id,name'])
            ->where(fn ($q) => $q->where('status', 'collected')->orWhere(fn ($q) => $q->where('status', 'released')->whereNotNull('received_at')))
            ->latest('done_at')
            ->limit(20)
            ->get()
            ->map(fn (Payout $p) => $this->row($p));

        return Inertia::render('admin/payments', [
            'feeRates' => \App\Support\Delivery::feeRates(),
            'stats' => [
                'volume' => (float) Payout::whereIn('status', ['released', 'collected'])->sum('gross'),
                'owed' => (float) Payout::where('status', 'commission_due')->sum('commission'),
                'held' => (float) Payout::where('status', 'holding')->sum('gross'),
                'earned' => (float) Payout::whereIn('status', ['released', 'collected'])->sum('commission'),
                'inprogress' => (int) $pending->count(),
            ],
            'log' => BillingLog::with('order.user:id,payout_method,payout_name,payout_bank,payout_number')->latest('id')->limit(40)->get()->map(fn ($l) => [
                'id' => $l->id,
                'order' => $this->number($l->order_id),
                'event' => $l->event,
                'amount' => $l->amount === null ? null : (float) $l->amount,
                'note' => $l->note,
                // online refunds (cancellations included): where to send the buyer's money back
                'refund_to' => $l->event === 'refund_issued' ? ($l->order?->user?->payoutAccount(masked: false) ?? false) : null,
                'when' => $l->created_at->diffForHumans(),
            ]),
            'pending' => $pending,
            'history' => $history,
        ]);
    }

    /* Delivery fee rates for new orders (orders already placed keep their fee) */
    public function deliveryFee(\Illuminate\Http\Request $request)
    {
        $data = $request->validate([
            'fee_base' => ['required', 'numeric', 'min:0', 'max:5000'],
            'fee_per_km' => ['required', 'numeric', 'min:0', 'max:500'],
        ]);
        foreach ($data as $key => $value) {
            DB::table('settings')->updateOrInsert(['key' => $key], ['value' => (string) $value]);
        }

        return back();
    }

    /* Admin collected the commission from the farmer (cash orders) */
    public function collect(Payout $payout)
    {
        DB::transaction(function () use ($payout) {
            $payout = Payout::lockForUpdate()->findOrFail($payout->id); // a double click logs the collection once
            abort_unless($payout->status === 'commission_due', 422);

            $payout->update([
                'status' => 'collected',
                'done_at' => now(),
            ]);

            Billing::log($payout->order_id, 'commission_collected', $payout, (float) $payout->commission, null, request()->user()->id);
        });

        return back();
    }
}
<?php

namespace App\Http\Controllers;

use App\Models\OrderItem;
use App\Models\Payout;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FarmerEarningsController extends Controller
{
    public function index(Request $request)
    {
        $me = $request->user();
        abort_unless($me->role === 'farmer', 403);

        $all = Payout::with('order.user:id,name', 'order.items')->where('seller_id', $me->id)->where('status', '!=', 'awaiting_payment')->latest()->get();

        // sales that count: paid online, or cash orders (refunded and cancelled ones do not count)
        $sold = $all->whereIn('status', ['released', 'commission_due', 'collected']);
        $cash = $sold->where('mode', 'collect');

        $months = collect(range(5, 0))->map(function ($ago) use ($sold) {
            $m = now()->subMonths($ago);

            return [
                'label' => $m->format('M'),
                'net' => round((float) $sold->filter(fn ($p) => $p->created_at->isSameMonth($m))->sum(fn ($p) => $p->gross - $p->commission), 2),
            ];
        })->values();

        $top = OrderItem::where('seller_id', $me->id)
            ->whereIn('order_id', $sold->pluck('order_id'))
            ->selectRaw('name, sum(subtotal) as total, count(*) as orders')
            ->groupBy('name')->orderByDesc('total')->limit(5)->get()
            ->map(fn ($i) => ['name' => $i->name, 'total' => (float) $i->total, 'orders' => (int) $i->orders]);

        return Inertia::render('farmer/earnings', [
            'stats' => [
                'sales' => (float) $sold->sum('gross'),
                'commission' => (float) $sold->sum('commission'),
                'net' => (float) $sold->sum(fn ($p) => $p->gross - $p->commission),
                'paid_online' => (float) $sold->where('status', 'released')->sum('net'),
                'held' => (float) $all->where('status', 'holding')->sum('net'),
                'cash_sales' => (float) $cash->sum('gross'),
                'owed' => (float) $all->where('status', 'commission_due')->sum('commission'),
                'refunded' => (float) $all->where('status', 'refunded')->sum('gross'),
                'orders' => $sold->count(),
            ],
            'payout' => $me->payoutAccount(),
            'months' => $months,
            'top' => $top,
            'rows' => $all->take(25)->map(fn ($p) => [
                'id' => $p->id,
                'number' => 'FL-' . str_pad($p->order_id, 5, '0', STR_PAD_LEFT),
                'buyer' => $p->order?->user?->name,
                'items' => $p->order?->items->where('seller_id', $me->id)->pluck('name')->join(', '),
                'gross' => (float) $p->gross,
                'commission' => (float) $p->commission,
                'net' => (float) ($p->gross - $p->commission),
                'status' => $p->status,   // released | commission_due | collected | refunded
                'mode' => $p->mode,
                'when' => $p->created_at->format('M j, Y'),
            ])->values(),
        ]);
    }
}

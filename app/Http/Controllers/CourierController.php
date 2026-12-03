<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payout;
use App\Support\Billing;
use App\Support\Refunds;
use App\Support\Uploads;
use Illuminate\Http\Request;
use Inertia\Inertia;

/* Courier portal (role = courier), like Barista Byte's "My deliveries": only the deliveries handed to this courier. */
class CourierController extends Controller
{
    public function index(Request $request)
    {
        $me = $this->courier($request);

        $mine = fn () => Payout::with(['order.user:id,name', 'order.items', 'seller:id,name,phone,pickup_address,pickup_note'])
            ->where('courier_id', $me)->where('fulfillment_status', 'shipped')->where('status', '!=', 'refunded');

        $row = function (Payout $p) {
            $o = $p->order;
            $address = $o->address;

            return [
                'id' => $p->id,
                'number' => 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT),
                'buyer' => $o->user?->name ?? 'Buyer',
                'phone' => $o->phone,
                'address' => $address,
                // Google Maps routes from the rider's own location; the checkout pin if there is one, else the typed address
                'maps' => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' . rawurlencode($o->lat !== null ? "{$o->lat},{$o->lng}" : $address),
                'farm' => ['name' => $o->sellerNames()[$p->seller_id] ?? $p->seller?->name, 'phone' => $p->seller?->phone, 'address' => $p->seller?->pickup_address, 'note' => $p->seller?->pickup_note],
                'items' => $o->items->where('seller_id', $p->seller_id)->map(fn ($i) => "{$i->quantity} {$i->unit} {$i->name}")->values(),
                // cash orders: the buyer pays this part in cash on delivery, the courier brings it to the farmer
                'collect' => $o->payment_method === 'cod' ? (float) $p->gross : 0.0,
                'shipped' => $p->shipped_at?->diffForHumans(),
                'delivered' => $p->delivered_at?->format('M j, Y g:i A'),
                'photo' => $p->deliveryPhotoUrl(),
            ];
        };

        return Inertia::render('courier/index', [
            // two small queries: open deliveries, and only the last 10 finished ones (history is not reloaded every 15 s)
            'toDeliver' => $mine()->whereNull('delivered_at')->whereNull('received_at')->latest('shipped_at')->get()->tap(fn ($ps) => Order::preloadSellerNames($ps->pluck('order')))->map($row)->values(),
            'delivered' => $mine()->whereNotNull('delivered_at')->latest('delivered_at')->limit(10)->get()->tap(fn ($ps) => Order::preloadSellerNames($ps->pluck('order')))->map($row)->values(),
        ]);
    }

    /* Dropped off. The buyer still confirms receipt, which releases the held money. */
    public function delivered(Request $request, Payout $payout)
    {
        $me = $this->mine($request, $payout);
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:255'],
            'photo' => ['nullable', 'image', 'max:4096'], // proof of delivery
        ]);

        $payout->update(['delivered_at' => now(), 'delivery_note' => $data['note'] ?? null, 'delivery_photo_path' => Uploads::store($request->file('photo'), 'delivery-photos', 'local')]);
        Billing::log($payout->order_id, 'courier_delivered', $payout, null, $data['note'] ?? null, $me);
        $payout->order->touch(); // refreshes the buyer's notification: "confirm once you receive it"
        $num = \App\Support\Notify::number($payout->order_id);
        \App\Support\Notify::send($payout->order->user_id, "Order {$num} was delivered", "The courier delivered order {$num}. Please open it and confirm you received it.", "/orders/{$payout->order_id}/confirmation");

        return back();
    }

    /* Could not deliver: the buyer is refunded for this part and the stock goes back to the farmer. */
    public function failed(Request $request, Payout $payout)
    {
        $me = $this->mine($request, $payout);
        $data = $request->validate(['reason' => ['required', 'string', 'max:200']]);

        Refunds::rejectPayout($payout, $me, 'Delivery failed: ' . $data['reason'], 'delivery_failed');
        $num = \App\Support\Notify::number($payout->order_id);
        \App\Support\Notify::send($payout->order->user_id, "Delivery of {$num} failed", "The courier could not deliver order {$num} ({$data['reason']}). That part was cancelled and anything you paid for it is refunded.", "/orders/{$payout->order_id}/confirmation");
        \App\Support\Notify::send($payout->seller_id, "Delivery of {$num} failed", "The courier could not deliver order {$num} ({$data['reason']}). The stock was put back.", '/farmer/orders');

        return back();
    }

    private function courier(Request $request): int
    {
        abort_unless($request->user()->role === 'courier', 403);

        return $request->user()->id;
    }

    // a courier can only act on their own, still-open delivery
    private function mine(Request $request, Payout $payout): int
    {
        $me = $this->courier($request);
        abort_unless($payout->courier_id === $me, 403);
        abort_unless($payout->fulfillment_status === 'shipped' && ! $payout->delivered_at && ! $payout->received_at && $payout->status !== 'refunded', 422, 'This delivery is already closed.');

        return $me;
    }
}

<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    private function notifications(int $me): array
    {
        $db = \Illuminate\Support\Facades\DB::class;

        $msgs = $db::table('messages')->join('users', 'users.id', '=', 'messages.sender_id')
            ->where('recipient_id', $me)->whereNull('read_at')
            ->groupBy('sender_id', 'users.name')
            ->selectRaw('sender_id, users.name, count(*) as n, max(messages.created_at) as at')->get()
            ->map(fn ($m) => ['text' => "{$m->n} new message(s) from {$m->name}", 'href' => "/messages?with={$m->sender_id}", 'at' => $m->at]);

        $orders = \App\Models\Order::with(['items', 'payouts'])->where('user_id', $me)->where('updated_at', '>=', now()->subDays(7))->latest('updated_at')->limit(5)->get()
            ->map(function ($o) {
                $num = 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT);
                $text = $o->payment_status === 'paid' ? "Order {$num}: payment received. Status: {$o->status}" : "Order {$num} is {$o->status}";
                if ($o->payouts->contains(fn ($p) => $p->fulfillment_status === 'shipped' && ! $p->received_at)) {
                    $text .= '. Your order is ready. Open it and confirm once you receive it';
                }
                if ($o->fulfillment === 'pickup') {
                    $text .= '. Pickup: ' . $o->pickupPoints()->map(fn ($p) => $p['seller'] . ' - ' . ($p['address'] ?? 'meet-up not set yet') . ($p['note'] ? " ({$p['note']})" : ''))->join('; ');
                }

                return ['text' => $text, 'href' => "/orders/{$o->id}/confirmation", 'at' => (string) $o->updated_at];
            });

        // Seller: orders touched in the last 7 days, with the payment state and (for pickup) the seller's own meet-up point
        $user = \App\Models\User::find($me);
        $incoming = $user?->role !== 'farmer' ? collect() : \App\Models\Payout::with('order.user:id,name')
            ->where('seller_id', $me)->where('status', '!=', 'awaiting_payment')->where('updated_at', '>=', now()->subDays(7))
            ->latest('updated_at')->limit(5)->get()->map(function ($p) use ($user) {
                $o = $p->order;
                $text = 'Order FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT) . ' from ' . ($o->user?->name ?? 'a buyer');
                $net = number_format((float) $p->net, 2);
                $text .= match (true) {
                    $p->received_at => ': received by the buyer. Completed',
                    $p->status === 'released' && $p->fulfillment_status === 'pending' => ": paid. PHP {$net} was sent to you. Accept it and start preparing",
                    $p->status === 'released' => ": paid. PHP {$net} was sent to you. Status: {$p->fulfillment_status}",
                    default => " is {$p->fulfillment_status} (cash order)",
                };
                if ($o->fulfillment === 'pickup') {
                    $text .= '. Pickup at: ' . ($user->pickup_address ?? 'your meet-up point is not set yet') . ($user->pickup_note ? " ({$user->pickup_note})" : '');
                }

                return ['text' => $text, 'href' => '/farmer/orders', 'at' => (string) $p->updated_at];
            });

        // Admin: commission earned (profit), nothing to approve
        $profit = $user?->role !== 'admin' ? collect() : \App\Models\BillingLog::whereIn('event', ['commission_earned', 'commission_collected'])
            ->where('created_at', '>=', now()->subDays(7))->latest('id')->limit(5)->get()
            ->map(fn ($l) => ['text' => 'Commission PHP ' . number_format((float) $l->amount, 2) . ' earned from FL-' . str_pad($l->order_id, 5, '0', STR_PAD_LEFT), 'href' => '/admin/payments', 'at' => (string) $l->created_at]);

        // Disputes: buyer sees updates, seller must respond to open ones, admin decides escalated ones
        $num = fn ($id) => 'FL-' . str_pad($id, 5, '0', STR_PAD_LEFT);
        $status = ['open' => 'waiting for the seller', 'escalated' => 'with FarmLinked admin', 'refunded' => 'refunded', 'rejected' => 'closed, no refund'];
        $disputes = \App\Models\Dispute::where('updated_at', '>=', now()->subDays(7))->where(fn ($q) => $q->where('buyer_id', $me)->orWhere('seller_id', $me)
            ->orWhereRaw('? = 1', [(int) ($user?->role === 'admin')]))->latest('updated_at')->limit(8)->get()
            ->map(function ($d) use ($me, $user, $num, $status) {
                if ($user?->role === 'admin' && $d->buyer_id !== $me && $d->seller_id !== $me) {
                    if (! $d->isActive()) {
                        return null;
                    }

                    return ['text' => "Dispute #{$d->id} on {$num($d->order_id)} " . ($d->status === 'escalated' ? 'needs your decision' : 'is open'), 'href' => '/admin/disputes', 'at' => (string) $d->updated_at];
                }
                if ($d->seller_id === $me) {
                    return ['text' => $d->status === 'open' ? "Buyer reported a problem with {$num($d->order_id)}. Please respond" : "Report #{$d->id} on {$num($d->order_id)}: {$status[$d->status]}", 'href' => '/farmer/orders', 'at' => (string) $d->updated_at];
                }

                return ['text' => "Your report #{$d->id} on {$num($d->order_id)}: {$status[$d->status]}", 'href' => '/cancellations-refunds', 'at' => (string) $d->updated_at];
            })->filter();

        return $msgs->concat($orders)->concat($incoming)->concat($profit)->concat($disputes)->sortByDesc('at')->values()->all();
    }

    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return array_merge(parent::share($request), [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],

            'cartCount' => $request->user() ? \App\Models\CartItem::where('user_id', $request->user()->id)->count() : 0,

            'unreadMessages' => $request->user() ? \Illuminate\Support\Facades\DB::table('messages')->where('recipient_id', $request->user()->id)->whereNull('read_at')->count() : 0,

            // Bell: unread messages per sender + my orders changed in the last 7 days
            'notifications' => fn () => $request->user() ? $this->notifications($request->user()->id) : [],

            // NEW: show the account setup popup only if the user
            // has not accepted the terms and has not skipped it yet
            'needsOnboarding' => $request->user()
                && !$request->user()->terms_accepted_at
                && !$request->user()->onboarding_skipped_at,
        ]);
    }
}
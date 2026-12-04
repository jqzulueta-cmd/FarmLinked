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
        $user = \App\Models\User::find($me);

        $msgs = $db::table('messages')->join('users', 'users.id', '=', 'messages.sender_id')
            ->where('recipient_id', $me)->whereNull('read_at')
            ->groupBy('sender_id', 'users.name')
            ->selectRaw('sender_id, users.name, count(*) as n, max(messages.created_at) as at')->get()
            ->map(fn ($m) => ['text' => "{$m->n} new message(s) from {$m->name}", 'href' => "/messages?with={$m->sender_id}", 'at' => $m->at]);

        $orders = \App\Models\Order::with(['items', 'payouts'])->where('user_id', $me)->where('updated_at', '>=', now()->subDays(7))->latest('updated_at')->limit(5)->get()
            ->tap(fn ($all) => \App\Models\Order::preloadSellerNames($all->where('fulfillment', 'pickup'))) // only pickup orders show seller names here
            ->map(function ($o) {
                $num = 'FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT);
                $text = $o->payment_status === 'paid' ? "Order {$num}: payment received. Status: {$o->status}" : "Order {$num} is {$o->status}";
                if ($o->payouts->contains(fn ($p) => $p->delivered_at && ! $p->received_at)) {
                    $text .= '. The courier delivered it. Open it and confirm you received it';
                } elseif ($o->payouts->contains(fn ($p) => $p->fulfillment_status === 'shipped' && ! $p->received_at)) {
                    $text .= '. Your order is ready. Open it and confirm once you receive it';
                    // shortcut: the note drops once the planned harvest date passes, fine while the bell only shows 7 days
                    if ($o->payouts->contains(fn ($p) => $p->fulfillment_status === 'shipped' && ! $p->received_at && $p->waitingForHarvest())) {
                        $text .= '. Good news: your pre-order was harvested early';
                    }
                }
                if ($o->status !== 'cancelled' && $o->payouts->contains(fn ($p) => $p->status === 'refunded')) {
                    $text .= '. A seller\'s part was cancelled and anything you paid for it was refunded';
                }
                if ($o->status !== 'cancelled' && $o->payouts->contains(fn ($p) => $p->cancel_declined_at && $p->fulfillment_status !== 'shipped')) {
                    $text .= '. The seller declined your cancellation request';
                }
                if ($o->fulfillment === 'pickup') {
                    $text .= '. Pickup: ' . $o->pickupPoints()->map(fn ($p) => $p['seller'] . ' - ' . ($p['address'] ?? 'meet-up not set yet') . ($p['note'] ? " ({$p['note']})" : ''))->join('; ');
                }

                return ['text' => $text, 'href' => "/orders/{$o->id}/confirmation", 'at' => (string) $o->updated_at, 'category' => 'orders'];
            });

        // Seller: orders touched in the last 7 days, with the payment state and (for pickup) the seller's own meet-up point
        $incoming = $user?->role !== 'farmer' ? collect() : \App\Models\Payout::with('order.user:id,name')
            ->where('seller_id', $me)->where('status', '!=', 'awaiting_payment')->where('updated_at', '>=', now()->subDays(7))
            ->latest('updated_at')->limit(5)->get()->map(function ($p) use ($user) {
                $o = $p->order;
                $text = 'Order FL-' . str_pad($o->id, 5, '0', STR_PAD_LEFT) . ' from ' . ($o->user?->name ?? 'a buyer');
                $net = number_format((float) $p->net, 2);
                $text .= match (true) {
                    $p->status === 'refunded' => $o->payment_method === 'online' ? ': cancelled and refunded' : ': cancelled',
                    $p->cancelPending() => ': the buyer asks to cancel. Approve or decline',
                    $p->received_at && $p->status === 'holding' => ": received by the buyer. PHP {$net} stays held until the report is decided",
                    $p->received_at => ": received by the buyer. Completed" . ($p->status === 'released' ? ". PHP {$net} was released to you" : ''),
                    $p->status === 'holding' && $p->fulfillment_status === 'pending' => ": paid. FarmLinked holds PHP {$net} for you until the buyer confirms receipt. Accept or reject it",
                    $p->status === 'holding' => ": paid (PHP {$net} held until the buyer confirms receipt). Status: {$p->fulfillment_status}",
                    $p->status === 'released' => ": paid. PHP {$net} was released to you. Status: {$p->fulfillment_status}",
                    default => " is {$p->fulfillment_status} (cash order)",
                };
                if ($o->fulfillment === 'pickup') {
                    $text .= '. Pickup at: ' . ($user->pickup_address ?? 'your meet-up point is not set yet') . ($user->pickup_note ? " ({$user->pickup_note})" : '');
                }

                return ['text' => $text, 'href' => '/farmer/orders', 'at' => (string) $p->updated_at, 'category' => 'orders'];
            });

        // Seller: listings down to their "warn me" level (a sale touches updated_at, so a new drop shows as new)
        $lowStock = $user?->role !== 'farmer' ? collect() : \App\Models\Product::where('user_id', $me)->where('status', 'active')
            ->whereNotNull('low_stock')->where('stock', '>', 0)->whereColumn('stock', '<=', 'low_stock')->latest('updated_at')->limit(5)
            ->get(['id', 'name', 'stock', 'unit', 'updated_at'])
            ->map(fn ($p) => ['text' => "Running low: {$p->name} has " . (float) $p->stock . " {$p->unit} left. Restock or update the listing", 'href' => "/farmer/products/{$p->id}/edit", 'at' => (string) $p->updated_at, 'category' => 'orders']);

        // Admin: commission earned (profit), nothing to approve
        $profit = $user?->role !== 'admin' ? collect() : \App\Models\BillingLog::whereIn('event', ['commission_earned', 'commission_collected'])
            ->where('created_at', '>=', now()->subDays(7))->latest('id')->limit(5)->get()
            ->map(fn ($l) => ['text' => 'Commission PHP ' . number_format((float) $l->amount, 2) . ' earned from FL-' . str_pad($l->order_id, 5, '0', STR_PAD_LEFT), 'href' => '/admin/payments', 'at' => (string) $l->created_at, 'category' => 'records']);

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

                    return ['text' => "Dispute #{$d->id} on {$num($d->order_id)} " . ($d->status !== 'escalated' ? 'is open' : ($d->seller_response === null ? 'is URGENT: the seller did not reply' : 'needs your decision')), 'href' => '/admin/disputes', 'at' => (string) $d->updated_at, 'category' => 'records'];
                }
                if ($d->seller_id === $me) {
                    return ['text' => $d->status === 'open' ? "Buyer reported a problem with {$num($d->order_id)}. Please respond" : "Report #{$d->id} on {$num($d->order_id)}: {$status[$d->status]}", 'href' => '/farmer/orders?tab=reported', 'at' => (string) $d->updated_at, 'category' => 'orders'];
                }

                return ['text' => "Your report #{$d->id} on {$num($d->order_id)}: {$status[$d->status]}", 'href' => '/cancellations-refunds', 'at' => (string) $d->updated_at, 'category' => 'others'];
            })->filter();

        // Courier: deliveries handed to them that are not dropped off yet
        $deliveries = $user?->role !== 'courier' ? collect() : \App\Models\Payout::where('courier_id', $me)->where('fulfillment_status', 'shipped')->whereNull('delivered_at')->whereNull('received_at')->where('status', '!=', 'refunded')->latest('shipped_at')->limit(5)->get()
            ->map(fn ($p) => ['text' => 'New delivery FL-' . str_pad($p->order_id, 5, '0', STR_PAD_LEFT) . ': pick it up at the farm'
                // only the seller's own courier is told a pre-order came early (same 7-day shortcut as the buyer's note)
                . ($user->courier_seller_id === $p->seller_id && ($h = $p->waitingForHarvest()) ? ". Pre-order harvested early (planned for {$h})" : ''),
                'href' => '/courier', 'at' => (string) $p->shipped_at, 'category' => 'deliveries']);

        // Admin: new accounts and open user/listing reports. Everyone: warnings the admin sent them.
        $isAdmin = $user?->role === 'admin';
        $signups = ! $isAdmin ? collect() : \App\Models\User::where('created_at', '>=', now()->subDays(7))->latest()->limit(5)->get(['id', 'name', 'created_at'])
            ->map(fn ($u) => ['text' => "New account registered: {$u->name}", 'href' => '/admin/users', 'at' => (string) $u->created_at, 'category' => 'people']);
        $deletions = ! $isAdmin ? collect() : $db::table('login_activities')->where('status', 'deleted')->where('created_at', '>=', now()->subDays(7))->latest()->limit(5)->get(['note', 'created_at'])
            ->map(fn ($l) => ['text' => "Account deleted: {$l->note}", 'href' => '/admin/users?tab=deleted', 'at' => (string) $l->created_at, 'category' => 'people']);
        $reports = ! $isAdmin ? collect() : \App\Models\Report::with('user:id,name')->where('status', 'open')->latest()->limit(5)->get()
            ->map(fn ($r) => ['text' => 'New report against ' . ($r->user?->name ?? 'a user') . ($r->product_id ? ' (listing)' : ''), 'href' => '/admin/reports', 'at' => (string) $r->created_at, 'category' => 'records']);
        $siteReviews = ! $isAdmin ? collect() : $db::table('platform_reviews')->join('users', 'users.id', '=', 'platform_reviews.user_id')
            ->where('platform_reviews.updated_at', '>=', now()->subDays(7))->latest('platform_reviews.updated_at')->limit(5)
            ->get(['users.name', 'platform_reviews.rating', 'platform_reviews.updated_at'])
            ->map(fn ($r) => ['text' => "Website review from {$r->name}: {$r->rating} of 5 stars", 'href' => '/admin/reviews?tab=website', 'at' => (string) $r->updated_at, 'category' => 'records']);
        $warnings = \App\Models\Report::where('user_id', $me)->where('status', 'warned')->where('handled_at', '>=', now()->subDays(7))->latest('handled_at')->limit(3)->get()
            ->map(fn ($r) => ['text' => 'Warning from FarmLinked: ' . (\App\Models\Report::REASONS[$r->reason] ?? $r->reason) . ($r->admin_note ? ". {$r->admin_note}" : ''), 'href' => '/dashboard', 'at' => (string) $r->handled_at, 'category' => 'others']);

        // New products from farmers I follow (added after I followed them)
        $followed = $db::table('products')->join('follows', 'follows.farmer_id', '=', 'products.user_id')->join('users', 'users.id', '=', 'products.user_id')
            ->where('follows.user_id', $me)->where('products.status', 'active')->whereNull('users.suspended_at')
            ->whereColumn('products.created_at', '>=', 'follows.created_at')->where('products.created_at', '>=', now()->subDays(7))
            ->latest('products.created_at')->limit(5)->get(['products.id', 'products.name', 'users.name as farmer', 'products.created_at'])
            ->map(fn ($p) => ['text' => "{$p->farmer} added a new product: {$p->name}", 'href' => "/products/{$p->id}", 'at' => (string) $p->created_at, 'category' => 'others']);

        // Seller: buyers' reviews of their products (hidden ones are not announced)
        $myReviews = $db::table('reviews')->join('users', 'users.id', '=', 'reviews.reviewer_id')->leftJoin('products', 'products.id', '=', 'reviews.product_id')
            ->where('reviews.farmer_id', $me)->where('reviews.is_hidden', false)->where('reviews.created_at', '>=', now()->subDays(7))
            ->latest('reviews.created_at')->limit(5)->get(['users.name', 'products.name as product', 'reviews.rating', 'reviews.created_at'])
            ->map(fn ($r) => ['text' => "{$r->name} reviewed " . ($r->product ?? 'your product') . ": {$r->rating} of 5 stars", 'href' => '/farmer/reviews', 'at' => (string) $r->created_at, 'category' => 'others']);

        // Applicant: the admin's decision on their latest "apply to sell" request
        $application = \App\Models\SellerApplication::where('user_id', $me)->latest('id')->first();
        $decision = collect();
        // no "you were approved" notice once the seller access has been revoked
        if ($application?->reviewed_at?->gte(now()->subDays(7)) && ($application->status !== 'approved' || $user->role === 'farmer')) {
            $approved = $application->status === 'approved';
            $decision->push([
                'text' => $approved
                    ? 'Your seller application was approved. You can now post your harvest from the seller dashboard'
                    : 'Your seller application was not approved' . ($application->admin_note ? ': ' . rtrim($application->admin_note, '. ') : '') . '. You can apply again',
                'href' => $approved ? '/farmer' : '/sell/apply',
                'at' => (string) $application->reviewed_at,
                'category' => 'others',
            ]);
        }

        $all = collect($msgs->concat($orders)->concat($incoming)->concat($lowStock)->concat($profit)->concat($disputes)->concat($signups)->concat($deletions)->concat($reports)->concat($siteReviews)->concat($warnings)->concat($deliveries)->concat($followed)->concat($decision)->concat($myReviews))
            ->filter(fn ($n) => ! $user->notifications_read_at || \Carbon\Carbon::parse($n['at'])->isAfter($user->notifications_read_at))
            ->sortByDesc('at')->values()->all();

        // array_values: keep each group a JSON array, not an object keyed by original index
        $in = fn (string $c) => array_values(array_filter($all, fn ($n) => ($n['category'] ?? 'others') === $c));

        return $isAdmin
            ? ['all' => $all, 'people' => $in('people'), 'records' => $in('records'), 'others' => $in('others')]
            : ['all' => $all, 'orders' => $in('orders'), 'deliveries' => $in('deliveries'), 'others' => $in('others')];
    }

    public function share(Request $request): array
    {
        \App\Models\Dispute::escalateOverdue(); // runs before the page loads, so no scheduler is needed

        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return array_merge(parent::share($request), [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],

            'cartCount' => fn () => $request->user() ? \App\Models\CartItem::where('user_id', $request->user()->id)->count() : 0,

            'unreadMessages' => fn () => $request->user() ? \Illuminate\Support\Facades\DB::table('messages')->where('recipient_id', $request->user()->id)->whereNull('read_at')->count() : 0,

            // admin sidebar badges: what is waiting on an admin
            'adminCounts' => fn () => $request->user()?->role === 'admin' ? [
                'applications' => \App\Models\SellerApplication::where('status', 'pending')->count(),
                'couriers' => \App\Models\CourierApplication::where('status', 'pending')->count(),
                'disputes' => \App\Models\Dispute::whereIn('status', ['open', 'escalated'])->count(),
                'reports' => \App\Models\Report::where('status', 'open')->count(),
            ] : null,

            // Bell: unread messages per sender + my orders changed in the last 7 days
            'notifications' => fn () => $request->user() ? $this->notifications($request->user()->id) : [],

            // one-time welcome setup, for new buyers only, until they accept the terms
            'needsOnboarding' => $request->user()
                && $request->user()->role === 'buyer'
                && ! $request->user()->terms_accepted_at
                && ! $request->user()->onboarding_skipped_at,
        ]);
    }
}
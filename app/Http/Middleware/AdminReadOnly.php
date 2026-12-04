<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Admins moderate the store, they do not shop in it. On the member side an admin may only
 * browse and message; buying, wishlists, follows, reviews and selling are refused.
 * An allowlist, so a new buyer feature is closed to admins until it is added here.
 */
class AdminReadOnly
{
    private const ALLOWED = [
        'dashboard', 'search.suggest', 'notifications.read',
        'products.show', 'upcoming-harvests', 'farmers',
        'messages', 'messages.store', 'messages.photo',
        // evidence photos the admin dispute page links to
        'disputes.photo', 'payouts.delivery-photo',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== 'admin' || $request->routeIs(...self::ALLOWED)) {
            return $next($request);
        }

        abort_unless($request->isMethod('GET'), 403, 'Admins can browse the store but not buy, review or sell.');

        return redirect('/admin');
    }
}

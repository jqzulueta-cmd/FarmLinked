<?php

use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            // An outside cron service calls this every minute: runs the scheduler and keeps Render's free instance awake.
            // Outside the web group on purpose: no session row per call. Unknown or unset token = 404.
            \Illuminate\Support\Facades\Route::get('/cron/{token}', function (string $token) {
                $expected = (string) config('services.cron.token');
                abort_unless(strlen($expected) >= 32 && hash_equals($expected, $token), 404);
                \Illuminate\Support\Facades\Artisan::call('schedule:run');

                return response('ok');
            })->middleware('throttle:10,1');
        },
    )
    ->withMiddleware(function (Middleware $middleware) {
        // only Render's proxy (or a local tunnel) can reach the app, so trust it; lets links come out as https
        // X-Forwarded-Host is NOT trusted: Platform::onlinePayments checks the host, and a forged header must not turn on free sandbox payments
        $middleware->trustProxies(at: '*', headers: \Illuminate\Http\Request::HEADER_X_FORWARDED_FOR | \Illuminate\Http\Request::HEADER_X_FORWARDED_PORT | \Illuminate\Http\Request::HEADER_X_FORWARDED_PROTO);

        $middleware->web(append: [
            \App\Http\Middleware\EnsureNotSuspended::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'admin.readonly' => \App\Http\Middleware\AdminReadOnly::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Database errors show a plain page instead of the technical one. Laravel still writes the details to the log.
        $exceptions->render(function (\PDOException $e) {
            // MySQL cannot be reached: stopped, wrong login, missing database or lost connection
            $offline = (bool) preg_match('/^SQLSTATE\[\w+\] \[(1044|1045|1049|2002|2003|2006|2013)\]|server has gone away/i', $e->getMessage());

            // otherwise a read or write failed (missing table or column, rejected value, duplicate entry...)
            return response()->view('errors.database', ['offline' => $offline], $offline ? 503 : 500);
        });
    })->create();
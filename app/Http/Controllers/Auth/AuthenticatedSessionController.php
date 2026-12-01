<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Show the login page.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('auth/login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $home = match ($request->user()->role) {
            'admin' => route('admin.dashboard', absolute: false),
            'courier' => route('courier', absolute: false),
            default => route('dashboard', absolute: false),
        };

        // a remembered admin page (opened before signing in) would give a non-admin a 403, so forget it
        $path = (string) parse_url((string) $request->session()->get('url.intended'), PHP_URL_PATH);
        if ($request->user()->role !== 'admin' && ($path === '/admin' || str_starts_with($path, '/admin/'))) {
            $request->session()->forget('url.intended');
        }

        return redirect()->intended($home);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
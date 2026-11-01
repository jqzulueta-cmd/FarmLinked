<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\Admin\AdminController;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

/* Member pages: any logged-in user */
Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::get('upcoming-harvests', fn () => Inertia::render('upcoming-harvests'))->name('upcoming-harvests');
    Route::get('farmers', fn () => Inertia::render('farmers'))->name('farmers');
    Route::get('market-prices', fn () => Inertia::render('market-prices'))->name('market-prices');
    Route::get('pre-orders', fn () => Inertia::render('pre-orders'))->name('pre-orders');
    Route::get('cart', fn () => Inertia::render('cart'))->name('cart');
    Route::get('orders', fn () => Inertia::render('orders'))->name('orders');
    Route::get('delivery-tracking', fn () => Inertia::render('delivery-tracking'))->name('delivery-tracking');
    Route::get('cancellations-refunds', fn () => Inertia::render('cancellations-refunds'))->name('cancellations-refunds');
    Route::get('messages', fn () => Inertia::render('messages'))->name('messages');
});

/* Admin pages: URLs start with /admin */
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminController::class, 'dashboard'])->name('dashboard');
    Route::get('/users', [AdminController::class, 'users'])->name('users');
    Route::get('/approvals', [AdminController::class, 'approvals'])->name('approvals');
    Route::get('/login-activity', [AdminController::class, 'loginActivity'])->name('login-activity');
    Route::get('/billings', [AdminController::class, 'billings'])->name('billings');
    Route::get('/reviews', [AdminController::class, 'reviews'])->name('reviews');
    Route::post('/approvals/{user}/approve', [AdminController::class, 'approve'])->name('approvals.approve');
    Route::post('/approvals/{user}/reject',  [AdminController::class, 'reject'])->name('approvals.reject');
    Route::post('/users/{user}/revoke',      [AdminController::class, 'revoke'])->name('users.revoke');
    Route::post('/reviews/{id}/toggle',      [AdminController::class, 'toggleReview'])->name('reviews.toggle');
    Route::delete('/reviews/{id}',           [AdminController::class, 'deleteReview'])->name('reviews.delete');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
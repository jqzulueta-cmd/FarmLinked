<?php

use App\Http\Controllers\Admin\AdminController;
use App\Http\Controllers\Admin\DisputeAdminController;
use App\Http\Controllers\Admin\PaymentAdminController;
use App\Http\Controllers\Admin\ReportAdminController;
use App\Http\Controllers\Admin\SellerApplicationAdminController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\DisputeController;
use App\Http\Controllers\FarmerController;
use App\Http\Controllers\FarmerEarningsController;
use App\Http\Controllers\FarmerOrderController;
use App\Http\Controllers\FarmersController;
use App\Http\Controllers\FeedController;
use App\Http\Controllers\FollowController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\WishlistController;
use App\Http\Controllers\OnboardingController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\SellerApplicationController;
use App\Http\Controllers\ShopController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', \App\Http\Controllers\LandingController::class)->name('home');

// Landing "apply to sell" button: guests register first, then land on the seller form (login honours the intended URL).
Route::get('sell', fn () => auth()->check()
    ? redirect()->route('sell.apply')
    : redirect()->setIntendedUrl(route('sell.apply'))->route('register'))->name('sell.start');

/* Logged-in users */
Route::middleware(['auth'])->group(function () {
    // Home = product feed
    Route::get('dashboard', [FeedController::class, 'index'])->name('dashboard');

    // One-time account setup (name, address, phone, terms) shown after the first login
    Route::post('onboarding', [OnboardingController::class, 'store'])->name('onboarding.store');

    // Become a seller
    Route::get('sell/apply', [SellerApplicationController::class, 'create'])->name('sell.apply');
    Route::post('sell/apply', [SellerApplicationController::class, 'store'])->name('sell.store');

    // Seller (farmer) area: only role = farmer gets in (checked inside the controller)
    Route::prefix('farmer')->name('farmer.')->group(function () {
        Route::get('/', [FarmerController::class, 'dashboard'])->name('dashboard');
        Route::post('pickup', [FarmerController::class, 'savePickup'])->name('pickup');
        Route::get('products', [FarmerController::class, 'products'])->name('products');
        Route::get('products/create', [FarmerController::class, 'create'])->name('products.create');
        Route::post('products', [FarmerController::class, 'store'])->name('products.store');
        Route::get('products/{product}/edit', [FarmerController::class, 'edit'])->name('products.edit');
        Route::put('products/{product}', [FarmerController::class, 'update'])->name('products.update');
        Route::post('products/{product}/photo', [FarmerController::class, 'photo'])->name('products.photo');
        Route::patch('products/{product}/toggle', [FarmerController::class, 'toggle'])->name('products.toggle');
        Route::delete('products/{product}', [FarmerController::class, 'destroy'])->name('products.destroy');

        // Incoming orders: farmer moves each order Pending -> Confirmed -> Shipped
        Route::get('orders', [FarmerOrderController::class, 'index'])->name('orders');
        Route::patch('orders/{payout}/status', [FarmerOrderController::class, 'update'])->name('orders.status');
        Route::patch('orders/{payout}/reject', [FarmerOrderController::class, 'reject'])->name('orders.reject');
        Route::patch('orders/{payout}/courier', [FarmerOrderController::class, 'courier'])->name('orders.courier');

        Route::get('harvests', [FarmerController::class, 'harvests'])->name('harvests');
        Route::get('earnings', [FarmerEarningsController::class, 'index'])->name('earnings');
        Route::get('messages', [MessageController::class, 'index'])->name('messages');
        Route::get('reviews', [ReviewController::class, 'farmer'])->name('reviews');
    });

    // Courier portal: only role = courier (checked inside the controller)
    Route::get('courier', [\App\Http\Controllers\CourierController::class, 'index'])->name('courier');
    Route::post('courier/{payout}/delivered', [\App\Http\Controllers\CourierController::class, 'delivered'])->name('courier.delivered');
    Route::post('courier/{payout}/failed', [\App\Http\Controllers\CourierController::class, 'failed'])->name('courier.failed');

    // Buyer: product details
    Route::get('products/{product}', [ShopController::class, 'show'])->name('products.show');

    // Buyer: cart
    Route::get('cart', [CartController::class, 'index'])->name('cart');
    Route::post('cart', [CartController::class, 'store'])->name('cart.store');
    Route::patch('cart/{item}', [CartController::class, 'update'])->name('cart.update');
    Route::delete('cart/{item}', [CartController::class, 'destroy'])->name('cart.destroy');

    // Buyer: checkout, order confirmation, mock payment
    Route::get('checkout', [CheckoutController::class, 'show'])->name('checkout');
    Route::post('checkout', [CheckoutController::class, 'store'])->name('checkout.store');
    Route::get('orders/{order}/confirmation', [CheckoutController::class, 'confirmation'])->name('orders.confirmation');
    Route::post('orders/{order}/pay', [CheckoutController::class, 'pay'])->name('orders.pay');

    // Buyer: orders and receipts
    Route::get('orders', [OrderController::class, 'index'])->name('orders');
    Route::post('orders/{order}/received', [OrderController::class, 'received'])->name('orders.received');
    Route::post('orders/{order}/cancel', [DisputeController::class, 'cancel'])->name('orders.cancel');
    Route::post('orders/{order}/dispute', [DisputeController::class, 'store'])->name('orders.dispute');
    Route::post('disputes/{dispute}/respond', [DisputeController::class, 'respond'])->name('disputes.respond');

    // Buyer pages
    Route::get('upcoming-harvests', fn () => Inertia::render('upcoming-harvests', [
        'harvests' => \App\Models\Product::with('user')->where('status', 'active')->whereDate('harvest_date', '>=', today())->orderBy('harvest_date')->get()->map(fn ($p) => [
            'id' => $p->id, 'crop' => $p->name, 'farmer' => $p->user?->name ?? 'Farmer', 'photo' => $p->photo_url,
            'date' => \Carbon\Carbon::parse($p->harvest_date)->format('M j, Y'), 'qty' => (float) $p->stock.' '.$p->unit, 'price' => (float) $p->price, 'unit' => $p->unit,
        ]),
    ]))->name('upcoming-harvests');
    Route::get('farmers', [FarmersController::class, 'index'])->name('farmers');
    Route::get('pre-orders', [OrderController::class, 'preOrders'])->name('pre-orders');
    Route::redirect('delivery-tracking', '/orders'); // order tracking lives on My Orders
    Route::get('cancellations-refunds', [DisputeController::class, 'mine'])->name('cancellations-refunds');
    Route::get('messages', [MessageController::class, 'index'])->name('messages');
    Route::post('messages', [MessageController::class, 'store'])->name('messages.store');

    Route::post('reviews', [ReviewController::class, 'store'])->name('reviews.store');
    Route::post('reports', [ReportController::class, 'store'])->name('reports.store');
    Route::get('wishlist', [WishlistController::class, 'index'])->name('wishlist');
    Route::post('wishlist/{product}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
    Route::post('farmers/{farmer}/follow', [FollowController::class, 'toggle'])->name('farmers.follow');
});

/* Admin pages: URLs start with /admin */
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminController::class, 'dashboard'])->name('dashboard');
    Route::get('/users', [AdminController::class, 'users'])->name('users');
    Route::get('/approvals', fn () => redirect('/admin/seller-applications'))->name('approvals');
    Route::get('/login-activity', [AdminController::class, 'loginActivity'])->name('login-activity');
    Route::get('/reviews', [AdminController::class, 'reviews'])->name('reviews');
    Route::post('/users/{user}/revoke',      [AdminController::class, 'revoke'])->name('users.revoke');
    Route::post('/delivery-rules', [AdminController::class, 'deliveryRules'])->name('delivery-rules');
    Route::post('/couriers', [AdminController::class, 'addCourier'])->name('couriers.store');
    Route::get('/reports', [ReportAdminController::class, 'index'])->name('reports');
    Route::post('/reports/{report}', [ReportAdminController::class, 'act'])->name('reports.act');
    Route::post('/users/{user}/suspend', [ReportAdminController::class, 'suspend'])->name('users.suspend');
    Route::post('/reviews/{id}/toggle',      [AdminController::class, 'toggleReview'])->name('reviews.toggle');
    Route::delete('/reviews/{id}',           [AdminController::class, 'deleteReview'])->name('reviews.delete');

    // Seller applications
    Route::get('/seller-applications', [SellerApplicationAdminController::class, 'index'])->name('seller-applications');
    Route::post('/seller-applications/{application}/approve', [SellerApplicationAdminController::class, 'approve'])->name('seller-applications.approve');
    Route::post('/seller-applications/{application}/reject', [SellerApplicationAdminController::class, 'reject'])->name('seller-applications.reject');
    Route::get('/seller-applications/{application}/file/{type}', [SellerApplicationAdminController::class, 'file'])->name('seller-applications.file');

    // Payments: pay farmers and collect commission
    Route::get('/payments', [PaymentAdminController::class, 'index'])->name('payments');
    Route::post('/payouts/{payout}/collect', [PaymentAdminController::class, 'collect'])->name('payouts.collect');
    Route::get('/disputes', [DisputeAdminController::class, 'index'])->name('disputes');
    Route::post('/disputes/{dispute}/resolve', [DisputeAdminController::class, 'resolve'])->name('disputes.resolve');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
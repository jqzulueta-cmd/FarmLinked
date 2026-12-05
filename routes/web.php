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

// Public policy pages (linked from the terms step and the seller application)
Route::get('privacy', fn () => Inertia::render('legal', ['doc' => 'privacy']))->name('privacy');
Route::get('cookies', fn () => Inertia::render('legal', ['doc' => 'cookies']))->name('cookies');

// Checkout and "apply to sell" need a verified email, but only once real mail is set up: with MAIL_MAILER=log nobody could get the link
$verified = config('mail.default') === 'log' ? [] : ['verified'];

/* Logged-in users */
Route::middleware(['auth', 'admin.readonly'])->group(function () use ($verified) {
    // Home = product feed
    Route::get('dashboard', [FeedController::class, 'index'])->name('dashboard');

    // Live suggestions for the top bar search
    Route::get('search/suggest', [\App\Http\Controllers\SearchController::class, 'suggest'])->middleware('throttle:120,1')->name('search.suggest');

    // One-time account setup (name, address, phone, terms) shown after the first login
    Route::post('onboarding', [OnboardingController::class, 'store'])->name('onboarding.store');

    // Notification bell: mark read up to now, or up to one item's timestamp
    Route::post('notifications/read', [\App\Http\Controllers\NotificationController::class, 'read'])->name('notifications.read');

    // Become a seller
    Route::get('sell/apply', [SellerApplicationController::class, 'create'])->middleware($verified)->name('sell.apply');
    Route::post('sell/apply', [SellerApplicationController::class, 'store'])->middleware($verified)->name('sell.store');

    // Become a courier
    Route::get('deliver/apply', [\App\Http\Controllers\CourierApplicationController::class, 'create'])->middleware($verified)->name('deliver.apply');
    Route::post('deliver/apply', [\App\Http\Controllers\CourierApplicationController::class, 'store'])->middleware($verified)->name('deliver.store');

    // Seller (farmer) area: only role = farmer gets in (checked inside the controller)
    Route::prefix('farmer')->name('farmer.')->group(function () {
        Route::get('/', [FarmerController::class, 'dashboard'])->name('dashboard');
        Route::post('pickup', [FarmerController::class, 'savePickup'])->name('pickup');
        Route::get('delivery', [\App\Http\Controllers\FarmerDeliveryController::class, 'index'])->name('delivery');
        Route::post('delivery', [\App\Http\Controllers\FarmerDeliveryController::class, 'saveRules'])->name('delivery.save');
        Route::post('couriers', [\App\Http\Controllers\FarmerDeliveryController::class, 'addCourier'])->name('couriers.store');
        Route::patch('couriers/{courier}', [\App\Http\Controllers\FarmerDeliveryController::class, 'updateCourier'])->name('couriers.update');
        Route::patch('couriers/{courier}/toggle', [\App\Http\Controllers\FarmerDeliveryController::class, 'toggleCourier'])->name('couriers.toggle');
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
        Route::post('orders/{payout}/cancel-request', [FarmerOrderController::class, 'answerCancel'])->name('orders.cancel-answer');
        Route::patch('orders/{payout}/courier', [FarmerOrderController::class, 'courier'])->name('orders.courier');

        Route::get('harvests', [FarmerController::class, 'harvests'])->name('harvests');
        Route::get('earnings', [FarmerEarningsController::class, 'index'])->name('earnings');
        Route::put('payout-account', [FarmerEarningsController::class, 'payoutAccount'])->name('payout-account');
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

    // Buyer: checkout, order confirmation, sandbox payment gateway
    Route::get('checkout', [CheckoutController::class, 'show'])->middleware($verified)->name('checkout');
    Route::post('checkout', [CheckoutController::class, 'store'])->middleware($verified)->name('checkout.store');
    Route::get('orders/{order}/confirmation', [CheckoutController::class, 'confirmation'])->name('orders.confirmation');
    Route::post('orders/{order}/pay', [CheckoutController::class, 'pay'])->name('orders.pay');
    Route::get('pay/sandbox', [CheckoutController::class, 'sandbox'])->name('pay.sandbox');
    Route::post('pay/sandbox', [CheckoutController::class, 'sandboxFinish'])->middleware('throttle:30,1')->name('pay.sandbox.finish');

    // Buyer: orders and receipts
    Route::get('orders', [OrderController::class, 'index'])->name('orders');
    Route::post('orders/{order}/received', [OrderController::class, 'received'])->name('orders.received');
    Route::post('orders/{order}/buy-again', [OrderController::class, 'buyAgain'])->name('orders.buy-again');
    Route::post('orders/{order}/cancel', [DisputeController::class, 'cancel'])->name('orders.cancel');
    Route::post('orders/{order}/dispute', [DisputeController::class, 'store'])->middleware('throttle:10,1')->name('orders.dispute'); // carries a photo upload
    Route::post('orders/{order}/cancel-request', [DisputeController::class, 'requestCancel'])->name('orders.cancel-request');
    Route::post('disputes/{dispute}/respond', [DisputeController::class, 'respond'])->name('disputes.respond');
    Route::get('disputes/{dispute}/photo', [\App\Http\Controllers\PhotoController::class, 'dispute'])->name('disputes.photo');
    Route::get('payouts/{payout}/delivery-photo', [\App\Http\Controllers\PhotoController::class, 'delivery'])->name('payouts.delivery-photo');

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
    Route::post('messages', [MessageController::class, 'store'])->middleware('throttle:30,1')->name('messages.store');
    Route::get('messages/{id}/photo', [\App\Http\Controllers\PhotoController::class, 'message'])->whereNumber('id')->name('messages.photo');

    Route::post('payouts/{payout}/courier-rating', [\App\Http\Controllers\CourierRatingController::class, 'store'])->middleware('throttle:10,1')->name('courier-rating.store');
    Route::post('reviews', [ReviewController::class, 'store'])->middleware('throttle:10,1')->name('reviews.store');
    Route::post('website-review', [ReviewController::class, 'storePlatform'])->middleware('throttle:10,1')->name('website-review.store');
    Route::post('reports', [ReportController::class, 'store'])->middleware('throttle:10,1')->name('reports.store');
    Route::get('wishlist', [WishlistController::class, 'index'])->name('wishlist');
    Route::post('wishlist/{product}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
    Route::post('farmers/{farmer}/follow', [FollowController::class, 'toggle'])->name('farmers.follow');
});

/* Admin pages: URLs start with /admin */
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminController::class, 'dashboard'])->name('dashboard');
    Route::get('/export/{what}', \App\Http\Controllers\Admin\ExportController::class)->whereIn('what', ['orders', 'payouts', 'users'])->name('export');
    Route::get('/users', [AdminController::class, 'users'])->name('users');
    Route::get('/approvals', fn () => redirect('/admin/seller-applications'))->name('approvals');
    Route::get('/login-activity', [AdminController::class, 'loginActivity'])->name('login-activity');
    Route::get('/reviews', [AdminController::class, 'reviews'])->name('reviews');
    Route::post('/users/{user}/revoke',      [AdminController::class, 'revoke'])->name('users.revoke');    Route::get('/reports', [ReportAdminController::class, 'index'])->name('reports');
    Route::post('/reports/{report}', [ReportAdminController::class, 'act'])->name('reports.act');
    Route::post('/users/{user}/suspend', [ReportAdminController::class, 'suspend'])->name('users.suspend');
    Route::post('/reviews/{id}/toggle',      [AdminController::class, 'toggleReview'])->name('reviews.toggle');
    Route::delete('/reviews/{id}',           [AdminController::class, 'deleteReview'])->name('reviews.delete');

    Route::post('/product-reviews/{id}/toggle', [AdminController::class, 'toggleProductReview'])->name('product-reviews.toggle');
    Route::delete('/product-reviews/{id}', [AdminController::class, 'deleteProductReview'])->name('product-reviews.delete');

    // Seller applications
    Route::get('/seller-applications', [SellerApplicationAdminController::class, 'index'])->name('seller-applications');
    Route::post('/seller-applications/{application}/approve', [SellerApplicationAdminController::class, 'approve'])->name('seller-applications.approve');
    Route::post('/seller-applications/{application}/reject', [SellerApplicationAdminController::class, 'reject'])->name('seller-applications.reject');
    Route::get('/seller-applications/{application}/file/{type}', [SellerApplicationAdminController::class, 'file'])->name('seller-applications.file');

    // Courier applications
    Route::get('/courier-applications', [\App\Http\Controllers\Admin\CourierApplicationAdminController::class, 'index'])->name('courier-applications');
    Route::post('/courier-applications/{application}/approve', [\App\Http\Controllers\Admin\CourierApplicationAdminController::class, 'approve'])->name('courier-applications.approve');
    Route::post('/courier-applications/{application}/reject', [\App\Http\Controllers\Admin\CourierApplicationAdminController::class, 'reject'])->name('courier-applications.reject');
    Route::get('/courier-applications/{application}/file/{type}', [\App\Http\Controllers\Admin\CourierApplicationAdminController::class, 'file'])->name('courier-applications.file');

    // Payments: pay farmers and collect commission
    Route::get('/payments', [PaymentAdminController::class, 'index'])->name('payments');
    Route::post('/payouts/{payout}/collect', [PaymentAdminController::class, 'collect'])->name('payouts.collect');
    Route::post('/delivery-fee', [PaymentAdminController::class, 'deliveryFee'])->name('delivery-fee');
    Route::get('/disputes', [DisputeAdminController::class, 'index'])->name('disputes');
    Route::post('/disputes/{dispute}/resolve', [DisputeAdminController::class, 'resolve'])->name('disputes.resolve');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
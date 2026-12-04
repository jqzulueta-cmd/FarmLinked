<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\Catalog;
use App\Support\Uploads;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FarmerController extends Controller
{
    /* Only approved sellers (role = farmer) may use these pages */
    private function farmer(Request $request): void
    {
        abort_unless($request->user()->role === 'farmer', 403);
    }

    /* No pickup location, no selling: sends the seller to the dashboard to pin it */
    private function pinFirst(): RedirectResponse
    {
        return redirect()->route('farmer.dashboard', ['pickup' => 'required']);
    }

    private function row(Product $p): array
    {
        return [
            'id' => $p->id,
            'name' => $p->name,
            'description' => $p->description,
            'category' => $p->category,
            'price' => (float) $p->price,
            'unit' => $p->unit,
            'stock' => (float) $p->stock,
            'low' => $p->isLowOnStock(),
            'harvest_date' => $p->harvest_date?->format('M d, Y'),
            'best_before' => $p->best_before?->format('M d, Y'),
            'photo' => $p->photoUrl(),
            'status' => $p->status,
            'posted' => $p->created_at->diffForHumans(),
        ];
    }

    public function dashboard(Request $request): Response
    {
        $this->farmer($request);
        $me = $request->user();
        $mine = Product::where('user_id', $me->id);

        // new orders waiting for the seller to accept or reject (same rule FarmerOrderController::reject allows)
        $waiting = \App\Models\Payout::with(['order.user:id,name', 'order.items'])->where('seller_id', $me->id)
            ->where('fulfillment_status', 'pending')->whereIn('status', ['holding', 'released', 'commission_due'])->oldest();

        // net earned per month, counted the same way as the Earnings page
        $sold = \App\Models\Payout::where('seller_id', $me->id)->whereIn('status', ['released', 'commission_due', 'collected'])
            ->where('created_at', '>=', now()->subMonths(5)->startOfMonth())->get(['gross', 'commission', 'created_at']);
        $months = collect(range(5, 0))->map(fn ($ago) => [
            'label' => now()->subMonths($ago)->format('M'),
            'net' => round((float) $sold->filter(fn ($p) => $p->created_at->isSameMonth(now()->subMonths($ago)))->sum(fn ($p) => $p->gross - $p->commission), 2),
        ])->values();

        return Inertia::render('farmer/dashboard', [
            'stats' => [
                'products' => (clone $mine)->count(),
                'active' => (clone $mine)->where('status', 'active')->count(),
                'low' => (clone $mine)->get()->filter(fn ($p) => $p->isLowOnStock())->count(),
                'waiting' => (clone $waiting)->count(),
                'oldest' => (clone $waiting)->first()?->created_at->diffForHumans(),
            ],
            'months' => $months,
            'waiting' => $waiting->limit(5)->get()->map(fn ($p) => [
                'id' => $p->id,
                'number' => 'FL-' . str_pad($p->order_id, 5, '0', STR_PAD_LEFT),
                'buyer' => $p->order->user?->name,
                'items' => $p->order->items->where('seller_id', $me->id)->map(fn ($i) => "{$i->name} {$i->quantity} {$i->unit}")->join(', '),
                'fulfillment' => $p->order->fulfillment,
                'gross' => (float) $p->gross,
                'placed' => $p->created_at->diffForHumans(),
            ]),
            'recent' => (clone $mine)->latest()->limit(5)->get()->map(fn ($p) => $this->row($p) + ['harvest_past' => $p->harvest_date?->isPast() ?? false]),
            'deliveryRules' => \App\Support\Delivery::rules($request->user()),
            'pickup' => ['address' => $request->user()->pickup_address, 'note' => $request->user()->pickup_note, 'lat' => $request->user()->pickup_lat, 'lng' => $request->user()->pickup_lng],
        ]);
    }

    // Seller sets where buyers can meet up and collect their pickup orders
    /* Harvest schedule: the seller's products with a harvest date, soonest first, with how much is already pre-ordered */
    public function harvests(Request $request)
    {
        $this->farmer($request);
        $ordered = DB::table('order_items')->join('payouts', fn ($j) => $j->on('payouts.order_id', '=', 'order_items.order_id')->whereColumn('payouts.seller_id', 'order_items.seller_id'))
            ->where('order_items.seller_id', $request->user()->id)->where('payouts.status', '!=', 'refunded')->where('payouts.fulfillment_status', '!=', 'shipped')
            ->groupBy('order_items.product_id')->selectRaw('order_items.product_id, sum(order_items.base_qty) as qty')->pluck('qty', 'product_id');

        return Inertia::render('farmer/harvest', [
            'rows' => Product::where('user_id', $request->user()->id)->whereNotNull('harvest_date')->orderBy('harvest_date')->get()->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'date' => \Carbon\Carbon::parse($p->harvest_date)->format('M j, Y'),
                'past' => \Carbon\Carbon::parse($p->harvest_date)->isPast(),
                'stock' => (float) $p->stock,
                'unit' => $p->unit,
                'ordered' => (float) ($ordered[$p->id] ?? 0),
                'status' => $p->status,
                'best_before' => $p->best_before?->format('M j, Y'),
                'expired' => $p->best_before && \Carbon\Carbon::parse($p->best_before)->isPast(),
            ]),
        ]);
    }

    public function savePickup(Request $request)
    {
        $this->farmer($request);
        $data = $request->validate([
            'pickup_address' => ['required', 'string', 'max:500'],
            'pickup_note' => ['nullable', 'string', 'max:300'],
            'pickup_lat' => ['required', 'numeric', 'between:-90,90'],
            'pickup_lng' => ['required', 'numeric', 'between:-180,180'],
        ], [
            'pickup_lat.required' => 'Pin your pickup point on the map.',
            'pickup_lng.required' => 'Pin your pickup point on the map.',
        ]);

        \Illuminate\Support\Facades\DB::table('users')->where('id', $request->user()->id)->update($data);

        return back();
    }

    public function products(Request $request): Response
    {
        $this->farmer($request);

        return Inertia::render('farmer/products', [
            'products' => Product::where('user_id', $request->user()->id)->latest()->get()->map(fn ($p) => $this->row($p)),
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $this->farmer($request);
        if (! $request->user()->hasPickupPin()) {
            return $this->pinFirst();
        }

        return Inertia::render('farmer/product-create', [
            'categories' => Catalog::CATEGORIES,
            'eggSizes' => Catalog::EGG_SIZES,
            'deliveryRules' => \App\Support\Delivery::rules($request->user()),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->farmer($request);
        if (! $request->user()->hasPickupPin()) {
            return $this->pinFirst();
        }

        Product::create($this->fields($request) + [
            'user_id' => $request->user()->id,
            'photo_path' => Uploads::store($request->file('photo'), 'products', 'public'),
            'status' => 'active',
        ]);

        return redirect()->route('farmer.products');
    }

    public function edit(Request $request, Product $product): Response
    {
        $this->owned($request, $product);

        return Inertia::render('farmer/product-create', [
            'categories' => Catalog::CATEGORIES,
            'eggSizes' => Catalog::EGG_SIZES,
            'deliveryRules' => \App\Support\Delivery::rules($request->user()),
            'product' => [
                'id' => $product->id,
                'name' => Catalog::baseName($product->name, $product->size), // the size is added back on save
                'description' => $product->description ?? '',
                'category' => $product->category,
                'size' => $product->size ?? '',
                'unit' => $product->unit,
                'kg_per_base' => (float) $product->kg_per_base,
                'unit_options' => $product->options(),
                'price' => (string) (float) $product->price,
                'stock' => (string) (float) $product->stock,
                'low_stock' => $product->low_stock === null ? '' : (string) (float) $product->low_stock,
                'harvest_date' => $product->harvest_date?->format('Y-m-d') ?? '',
                'best_before' => $product->best_before?->format('Y-m-d') ?? '',
                'photo' => $product->photoUrl(),
            ],
        ]);
    }

    /* Edit a listing. Orders already placed keep their own copy of name, unit and price. */
    public function update(Request $request, Product $product): RedirectResponse
    {
        $this->owned($request, $product);

        $fields = $this->fields($request, $product);
        if ($request->hasFile('photo')) {
            $old = $product->photo_path;
            $fields['photo_path'] = Uploads::store($request->file('photo'), 'products', 'public');
        }
        $product->update($fields);

        // only delete files this app stored for this product; shared sample images stay
        if (isset($old) && $old && Product::where('photo_path', $old)->doesntExist()) {
            Uploads::delete('public', $old);
        }

        return redirect()->route('farmer.products');
    }

    private function owned(Request $request, Product $product): void
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);
        abort_if($product->status === 'removed', 422, 'FarmLinked removed this listing after a report.');
    }

    /** Validated listing fields shared by add and edit. */
    private function fields(Request $request, ?Product $product = null): array
    {
        // dates start today (Philippine time); a date already saved on the listing may stay as it is
        $today = now('Asia/Manila')->toDateString();
        $notPast = fn (string $key) => $product?->$key && $product->$key->format('Y-m-d') === $request->input($key) ? [] : ['after_or_equal:' . $today];

        // pieces, trays, packs... are counted in whole numbers; only kg and liter take decimals
        $count = in_array($request->input('unit'), ['kg', 'liter'], true) ? [] : ['integer'];

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category' => ['required', Rule::in(array_keys(Catalog::CATEGORIES))],
            'size' => ['required_if:category,Eggs', 'nullable', Rule::in(array_keys(Catalog::EGG_SIZES))],
            'unit' => ['required', 'string'],
            'kg_per_base' => ['required', 'numeric', 'min:0.001', 'max:1000'],
            'unit_options' => ['required', 'array'],
            'unit_options.*' => ['nullable', 'numeric', 'max:10000'],
            'price' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:100000'],
            'stock' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:100000', ...$count],
            'low_stock' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:100000', ...$count],
            'harvest_date' => ['nullable', 'date', 'before:2100-01-01', ...$notPast('harvest_date')],
            'best_before' => ['nullable', 'date', 'after_or_equal:harvest_date', 'before:2100-01-01', ...$notPast('best_before')],
            'photo' => ['nullable', 'image', 'max:4096'],
        ], [
            'harvest_date.after_or_equal' => 'The harvest date cannot be in the past.',
            'best_before.after_or_equal' => 'The best before date cannot be in the past or earlier than the harvest date.',
        ]);

        // checks the units belong to the category and builds e.g. ['piece' => 1, 'tray' => 30]
        $unitOptions = Catalog::normalize($data['category'], $data['unit'], $data['unit_options']);

        $size = $data['category'] === 'Eggs' ? $data['size'] : null; // sizes only apply to eggs

        // kg and liter always count as 1 kg per unit
        $kgPerBase = in_array($data['unit'], ['kg', 'liter'], true) ? 1 : $data['kg_per_base'];

        return [
            'name' => Catalog::sizedName($data['name'], $size),
            'size' => $size,
            'description' => $data['description'] ?? null,
            'category' => $data['category'],
            'price' => $data['price'],
            'unit' => $data['unit'],
            'kg_per_base' => $kgPerBase,
            'unit_options' => $unitOptions,
            'stock' => $data['stock'],
            // left empty: warn at a tenth of the stock entered now
            'low_stock' => $data['low_stock'] ?? round((float) $data['stock'] * 0.1, 2),
            'harvest_date' => $data['harvest_date'] ?? null,
            'best_before' => $data['best_before'] ?? null,
        ];
    }

    public function toggle(Request $request, Product $product): RedirectResponse
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);
        abort_if($product->status === 'removed', 422, 'FarmLinked removed this listing after a report.');

        if ($product->status !== 'active' && ! $request->user()->hasPickupPin()) {
            return $this->pinFirst(); // showing a hidden listing again is selling too
        }

        $product->update(['status' => $product->status === 'active' ? 'hidden' : 'active']);

        return back();
    }

    /* Seller replaces (or adds) the photo of one of their own products */
    public function photo(Request $request, Product $product): RedirectResponse
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);

        $request->validate(['photo' => ['required', 'image', 'max:4096']]);

        $old = $product->photo_path;
        $product->update(['photo_path' => Uploads::store($request->file('photo'), 'products', 'public')]);

        // only delete files this app stored for this product; shared sample images stay
        if ($old && Product::where('photo_path', $old)->doesntExist()) {
            Uploads::delete('public', $old);
        }

        return back();
    }

    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);
        // a cancel or reject on an unfinished order puts stock back into this product; deleted, that stock would vanish
        abort_if(\App\Models\Payout::where('seller_id', $product->user_id)->where('status', '!=', 'refunded')->whereNull('received_at')
            ->whereHas('order.items', fn ($q) => $q->where('product_id', $product->id))->exists(),
            422, 'This product is in orders that are not finished yet. Hide it for now and delete it once those orders are done.');

        $photo = $product->photo_path;
        $product->delete();
        // like update(): only delete the file when no other listing uses it (shared sample images stay)
        if ($photo && Product::where('photo_path', $photo)->doesntExist()) {
            Uploads::delete('public', $photo);
        }

        return back();
    }
}
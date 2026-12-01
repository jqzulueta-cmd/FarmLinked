<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\Catalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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
            'harvest_date' => $p->harvest_date?->format('M d, Y'),
            'photo' => $p->photoUrl(),
            'status' => $p->status,
            'posted' => $p->created_at->diffForHumans(),
        ];
    }

    public function dashboard(Request $request): Response
    {
        $this->farmer($request);
        $mine = Product::where('user_id', $request->user()->id);

        return Inertia::render('farmer/dashboard', [
            'stats' => [
                'products' => (clone $mine)->count(),
                'active' => (clone $mine)->where('status', 'active')->count(),
                'stock' => (float) (clone $mine)->sum('stock'),
            ],
            'recent' => (clone $mine)->latest()->limit(5)->get()->map(fn ($p) => $this->row($p)),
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
            ]),
        ]);
    }

    public function savePickup(Request $request)
    {
        $this->farmer($request);
        $data = $request->validate([
            'pickup_address' => ['required', 'string', 'max:500'],
            'pickup_note' => ['nullable', 'string', 'max:300'],
            'pickup_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'pickup_lng' => ['nullable', 'numeric', 'between:-180,180'],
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

    public function create(Request $request): Response
    {
        $this->farmer($request);

        return Inertia::render('farmer/product-create', [
            'categories' => Catalog::CATEGORIES,
            'eggSizes' => Catalog::EGG_SIZES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->farmer($request);

        Product::create($this->fields($request) + [
            'user_id' => $request->user()->id,
            'photo_path' => $request->file('photo')?->store('products', 'public'),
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
                'harvest_date' => $product->harvest_date?->format('Y-m-d') ?? '',
                'photo' => $product->photoUrl(),
            ],
        ]);
    }

    /* Edit a listing. Orders already placed keep their own copy of name, unit and price. */
    public function update(Request $request, Product $product): RedirectResponse
    {
        $this->owned($request, $product);

        $fields = $this->fields($request);
        if ($request->hasFile('photo')) {
            $old = $product->photo_path;
            $fields['photo_path'] = $request->file('photo')->store('products', 'public');
        }
        $product->update($fields);

        // only delete files this app stored for this product; shared sample images stay
        if (isset($old) && $old && Product::where('photo_path', $old)->doesntExist()) {
            Storage::disk('public')->delete($old);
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
    private function fields(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category' => ['required', Rule::in(array_keys(Catalog::CATEGORIES))],
            'size' => ['required_if:category,Eggs', 'nullable', Rule::in(array_keys(Catalog::EGG_SIZES))],
            'unit' => ['required', 'string'],
            'kg_per_base' => ['required', 'numeric', 'min:0.001'],
            'unit_options' => ['required', 'array'],
            'price' => ['required', 'numeric', 'min:0.01'],
            'stock' => ['required', 'numeric', 'min:0'],
            'harvest_date' => ['nullable', 'date'],
            'photo' => ['nullable', 'image', 'max:4096'],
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
            'harvest_date' => $data['harvest_date'] ?? null,
        ];
    }

    public function toggle(Request $request, Product $product): RedirectResponse
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);
        abort_if($product->status === 'removed', 422, 'FarmLinked removed this listing after a report.');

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
        $product->update(['photo_path' => $request->file('photo')->store('products', 'public')]);

        // only delete files this app stored for this product; shared sample images stay
        if ($old && Product::where('photo_path', $old)->doesntExist()) {
            Storage::disk('public')->delete($old);
        }

        return back();
    }

    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $this->farmer($request);
        abort_unless($product->user_id === $request->user()->id, 403);

        if ($product->photo_path) {
            Storage::disk('public')->delete($product->photo_path);
        }
        $product->delete();

        return back();
    }
}
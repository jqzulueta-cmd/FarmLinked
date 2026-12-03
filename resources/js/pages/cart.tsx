import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';

const breadcrumbs = [{ title: 'My Cart', href: '/cart' }];

type Item = {
    id: number;
    product_id: number;
    name: string;
    photo: string | null;
    preorder: string | null;
    unit: string;
    unit_price: number;
    max: number;
    quantity: number;
    kg: number;
    subtotal: number;
};

type Props = { items: Item[]; subtotal: number; deliveryKg: number; needKg: number; split: boolean; notice?: string | null };

const fmt = (n: number) => Math.round(n * 100) / 100;

export default function Cart({ items, subtotal, deliveryKg: totalKg, needKg, split, notice }: Props) {
    const qualifies = totalKg >= needKg;
    const pct = Math.min(100, Math.round((totalKg / needKg) * 100));

    const setQty = (item: Item, quantity: number) => {
        if (quantity < 1 || quantity > item.max) return;
        router.patch(`/cart/${item.id}`, { quantity }, { preserveScroll: true });
    };

    const remove = (item: Item) => router.delete(`/cart/${item.id}`, { preserveScroll: true });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Cart" />
            <div className="w-full">
                <h1 className="mb-4 fl-title">My Cart</h1>
                {notice && (
                    <p role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        {notice}
                    </p>
                )}

                {items.length === 0 ? (
                    <div className="fl-panel p-10 text-center">
                        <p className="text-sm text-muted-foreground">Your cart is empty.</p>
                        <Link href="/dashboard" className="mt-4 inline-block rounded-full bg-[#D4F34A] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
                            Browse products
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                        {/* items */}
                        <div className="flex flex-col gap-3">
                            {items.map((item) => (
                                <div key={item.id} className="flex gap-3 fl-panel p-3">
                                    <Link href={`/products/${item.product_id}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-24 dark:bg-neutral-800">
                                        {item.photo && <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />}
                                    </Link>
                                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                                        <div>
                                            <p className="font-semibold">{item.name}</p>
                                            {item.preorder && <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Pre-order · ready on {item.preorder}</p>}
                                            <p className="text-xs text-muted-foreground">
                                                ₱{item.unit_price.toLocaleString()} / {unitLabel(item.unit)} · {item.quantity} {unitLabel(item.unit)} = {fmt(item.kg)} kg
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => setQty(item, item.quantity - 1)} className="h-7 w-7 rounded-full border hover:bg-neutral-100 dark:hover:bg-neutral-800">
                                                    −
                                                </button>
                                                <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                                                <button onClick={() => setQty(item, item.quantity + 1)} className="h-7 w-7 rounded-full border hover:bg-neutral-100 dark:hover:bg-neutral-800">
                                                    +
                                                </button>
                                                <button onClick={() => remove(item)} className="ml-3 text-sm text-red-600 underline">
                                                    Remove
                                                </button>
                                            </div>
                                            <p className="font-bold">₱{item.subtotal.toLocaleString()}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* summary + delivery qualification */}
                        <aside className="h-fit space-y-4 fl-panel p-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="text-lg font-bold">₱{subtotal.toLocaleString()}</span>
                            </div>

                            {split && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Your ready items and pre-order items will be 2 separate orders, so you can get the ready ones first. Each needs its own minimum for delivery.</p>}
                            <div className="rounded-xl border p-3">
                                <p className="text-sm font-semibold">Delivery requirement progress</p>
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xl font-bold">
                                        {fmt(totalKg)} / {needKg} kg
                                    </p>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                            qualifies ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-700'
                                        }`}
                                    >
                                        {pct}%
                                    </span>
                                </div>
                                <div className="my-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700">
                                    <div className="h-2 rounded-full bg-green-600" style={{ width: `${pct}%` }} />
                                </div>
                                <p className="text-sm">{qualifies ? 'You qualify for delivery!' : `Add ${fmt(needKg - totalKg)} kg more to qualify for delivery!`}</p>
                                <p className="mt-1 text-xs text-muted-foreground">Farther places need more kilos. Checkout shows the exact amount once you pin your place.</p>
                            </div>

                            {/* always open: pickup has no minimum, checkout blocks delivery by itself */}
                            <Link href="/checkout" className="block rounded-full bg-[#D4F34A] py-3 text-center text-sm font-bold text-[#0D3B2E] hover:brightness-95">
                                Proceed to checkout
                            </Link>
                            {!qualifies && (
                                <>
                                    <p className="text-center text-xs text-muted-foreground">Not enough for delivery yet. You can still choose pickup.</p>
                                    <Link href="/dashboard" className="block text-center text-sm font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                        Add more products
                                    </Link>
                                </>
                            )}
                        </aside>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
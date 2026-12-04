import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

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

/** − [typed amount] + in one pill. Typing commits on Enter or leaving the box, clamped to 1..stock left. */
function QtyStepper({ item, onChange }: { item: Item; onChange: (q: number) => void }) {
    const [draft, setDraft] = useState(String(item.quantity));
    useEffect(() => setDraft(String(item.quantity)), [item.quantity]);
    const commit = () => {
        const q = Math.min(item.max, Math.max(1, Math.floor(Number(draft)) || 1));
        setDraft(String(q));
        if (q !== item.quantity) onChange(q);
    };
    const btn = "flex size-10 items-center justify-center text-lg font-bold text-[#0D3B2E] transition hover:bg-[#0D3B2E]/5 disabled:opacity-30 disabled:hover:bg-transparent sm:size-9 dark:text-white dark:hover:bg-white/10";
    return (
        <div className="flex flex-col gap-1">
            <div className="inline-flex items-center overflow-hidden rounded-full border border-[#E2E8DF] bg-white dark:border-neutral-700 dark:bg-neutral-900">
                <button type="button" onClick={() => onChange(item.quantity - 1)} disabled={item.quantity <= 1} aria-label={`Less ${item.name}`} className={btn}>
                    −
                </button>
                <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={item.max}
                    value={draft}
                    // whole numbers only, and never above the stock left, even while typing
                    onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, '');
                        setDraft(v && Number(v) > item.max ? String(item.max) : v);
                    }}
                    onBlur={commit}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    aria-label={`Quantity of ${item.name}, up to ${item.max}`}
                    className="h-10 w-14 border-x border-[#E2E8DF] bg-transparent text-center text-base font-bold tabular-nums outline-none [appearance:textfield] focus:bg-[#22C55E]/10 sm:h-9 sm:text-sm dark:border-neutral-700 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button type="button" onClick={() => onChange(item.quantity + 1)} disabled={item.quantity >= item.max} aria-label={`More ${item.name}`} className={btn}>
                    +
                </button>
            </div>
            <span className="pl-1 text-xs text-muted-foreground">{item.max} {unitLabel(item.unit)} left</span>
        </div>
    );
}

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
                        <Link href="/dashboard" className="mt-4 inline-block rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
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
                                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                                            <div className="flex items-start gap-3">
                                                <QtyStepper item={item} onChange={(q) => setQty(item, q)} />
                                                <button onClick={() => remove(item)} className="flex h-10 items-center text-sm text-red-600 underline sm:h-9">
                                                    Remove
                                                </button>
                                            </div>
                                            <p className="flex h-10 items-center font-bold sm:h-9">₱{item.subtotal.toLocaleString()}</p>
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
                            <Link href="/checkout" className="block rounded-full bg-[#22C55E] py-3 text-center text-sm font-bold text-[#0D3B2E] hover:brightness-95">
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
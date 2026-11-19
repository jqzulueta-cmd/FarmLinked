import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';

const breadcrumbs = [{ title: 'My Cart', href: '/cart' }];

type Item = {
    id: number;
    product_id: number;
    name: string;
    photo: string | null;
    unit: string;
    unit_price: number;
    max: number;
    quantity: number;
    kg: number;
    subtotal: number;
};

type Props = { items: Item[]; subtotal: number; totalKg: number; needKg: number };

const fmt = (n: number) => Math.round(n * 100) / 100;

export default function Cart({ items, subtotal, totalKg, needKg }: Props) {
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
            <div className="mx-auto w-full max-w-4xl p-4">
                <h1 className="mb-4 text-2xl font-bold text-[#0D3B2E] dark:text-white">My Cart</h1>

                {items.length === 0 ? (
                    <div className="rounded-2xl border p-10 text-center">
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
                                <div key={item.id} className="flex gap-3 rounded-2xl border p-3">
                                    <Link href={`/products/${item.product_id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800">
                                        {item.photo && <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />}
                                    </Link>
                                    <div className="flex flex-1 flex-col justify-between">
                                        <div>
                                            <p className="font-semibold">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                ₱{item.unit_price.toLocaleString()} / {unitLabel(item.unit)} · {item.quantity} {unitLabel(item.unit)} = {fmt(item.kg)} kg
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between">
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
                        <aside className="h-fit space-y-4 rounded-2xl border p-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="text-lg font-bold">₱{subtotal.toLocaleString()}</span>
                            </div>

                            <div className="rounded-xl border p-3">
                                <p className="text-sm font-semibold">Delivery requirement progress</p>
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xl font-bold">
                                        {fmt(totalKg)} / {needKg} kg
                                    </p>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                            qualifies ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                                        }`}
                                    >
                                        {pct}%
                                    </span>
                                </div>
                                <div className="my-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700">
                                    <div className="h-2 rounded-full bg-green-600" style={{ width: `${pct}%` }} />
                                </div>
                                <p className="text-sm">{qualifies ? 'You qualify for delivery!' : `Add ${fmt(needKg - totalKg)} kg more to qualify for delivery!`}</p>
                            </div>

                            {qualifies ? (
                                <Link href="/checkout" className="block rounded-full bg-[#D4F34A] py-3 text-center text-sm font-bold text-[#0D3B2E] hover:brightness-95">
                                    Proceed to checkout
                                </Link>
                            ) : (
                                <>
                                    <button disabled className="w-full rounded-full bg-neutral-200 py-3 text-sm font-bold text-neutral-500 dark:bg-neutral-800">
                                        Proceed to checkout
                                    </button>
                                    <Link href="/dashboard" className="block text-center text-sm font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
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
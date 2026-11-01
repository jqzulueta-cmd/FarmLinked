import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'My Cart', href: '/cart' }];

type Item = { id: number; name: string; farmer: string; price: number; qty: number };

const initial: Item[] = [];

export default function Cart() {
    const [items, setItems] = useState(initial);

    const change = (id: number, delta: number) =>
        setItems((all) => all.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)));
    const remove = (id: number) => setItems((all) => all.filter((i) => i.id !== id));
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Cart" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="My Cart" subtitle="Review your items before placing the order." />
                {items.length === 0 ? (
                    <p className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">Your cart is empty.</p>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                        <div className="flex flex-col gap-3">
                            {items.map((i) => (
                                <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm">
                                    <div>
                                        <p className="font-bold text-[#004839] dark:text-white">{i.name}</p>
                                        <p className="text-sm text-muted-foreground">{i.farmer} · ₱{i.price}/kg</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button onClick={() => change(i.id, -5)} className="h-8 w-8 rounded-full border font-bold">−</button>
                                        <span className="w-16 text-center text-sm font-semibold">{i.qty} kg</span>
                                        <button onClick={() => change(i.id, 5)} className="h-8 w-8 rounded-full border font-bold">+</button>
                                    </div>
                                    <p className="w-24 text-right font-bold">₱{(i.price * i.qty).toLocaleString()}</p>
                                    <button onClick={() => remove(i.id)} className="text-sm font-semibold text-red-600 hover:underline">Remove</button>
                                </div>
                            ))}
                        </div>
                        <div className="h-fit rounded-2xl border p-5 shadow-sm">
                            <h3 className="font-bold text-[#004839] dark:text-white">Order summary</h3>
                            <div className="mt-3 flex justify-between text-sm"><span>Items</span><span>{items.length}</span></div>
                            <div className="mt-1 flex justify-between text-lg font-bold"><span>Total</span><span>₱{total.toLocaleString()}</span></div>
                            <p className="mt-2 text-xs text-muted-foreground">Payment is cash on delivery.</p>
                            <button className="mt-4 w-full rounded-full bg-[#E5FB6E] py-3 text-sm font-bold text-[#004839]">Place order</button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}